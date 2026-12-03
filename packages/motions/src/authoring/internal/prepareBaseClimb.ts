import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { HumanLadder } from "../../climbing/internal/HumanLadder";
import { planLadderAccess } from "../../climbing/internal/planLadderAccess";
import { planTreeClimb } from "../../climbing/internal/planTreeClimb";
import { prepareLadderCourse } from "../../climbing/internal/prepareLadderCourse";
import { prepareLadderDescent } from "../../climbing/internal/prepareLadderDescent";
import { planHumanHang } from "../../compose/internal/planHumanHang";
import type { IHumanPlan } from "../../compose/prepared/IHumanPlan";
import { planHumanAction } from "../../compose/prepared/planHumanAction";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareBaseHandsCourse } from "./prepareBaseHandsCourse";
import { prepareBasePhasePlan } from "./prepareBasePhasePlan";

/** Place the shared climb course on its authored window. */
export function prepareBaseClimb<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IClimb<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  if (!(0 <= start && start < end && end <= props.phases.end))
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      reason: "the climb window must be ordered within the action",
      fix: "place the end after the start within the phases",
    });
  const horizon: number = props.phases.end - start;
  const plan: IHumanPlan = prepareCourse(context, props, start, horizon);
  if (end - start < plan.end - 1e-9)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter", axis: "end", value: end,
      feasible: { kind: "range", minimum: start + plan.end, maximum: props.phases.end, unit: "s" },
      reason: "the allotted seconds shorten the fitted course",
      fix: "end the climb at or after its measured duration",
    });

  const scale: number = (end - start) / plan.end;
  const events: readonly IAutoMovieMotionEvent[] = [
    ...plan.events,
    ...arrivals(plan).map(
      (time, i): IAutoMovieMotionEvent => ({ name: `move${i + 1}`, time }),
    ),
  ].map(({ name, time }): IAutoMovieMotionEvent => ({ name, time: placed(time) }));
  const part: IAutoMovieMotionHumanPreparedPart = prepareBasePhasePlan(
    plan,
    [{ time: start, source: 0 }, { time: end, source: plan.end }],
    props.phases.end,
    events,
  );
  if (props.route.type !== "hands") return part;
  // The last transfer releases its outgoing grip at the course end. Only the
  // last grip continues through an authored tail after that transfer.
  return {
    ...part,
    contacts: plan.contacts.map(
      (contact, i): IAutoMovieMotionHumanPreparedContact => ({
        ...contact,
        start: i === 0 ? 0 : placed(contact.start * plan.end) / props.phases.end,
        end: i === plan.contacts.length - 1
          ? 1
          : placed(contact.end * plan.end) / props.phases.end,
      }),
    ),
  };

  function placed(time: number): number {
    return time === plan.end ? end : start + time * scale;
  }
}

/** Read the duration and limb contacts from the same course used by climb. */
export function measureBaseClimb(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
): IAutoMovieMotionHumanBase.IClimbMeasure {
  try {
    const plan: IHumanPlan = prepareCourse(context, props, 0);
    return { success: true, duration: plan.end, moves: arrivals(plan).length };
  } catch (error) {
    if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
    const { kind, axis, value, feasible, reason, fix } = error;
    return { success: false, kind, axis, value, feasible, reason, fix };
  }
}

/** Bind the fixed geometry and use the existing access or branch course. */
function prepareCourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
  start: number,
  horizon?: number,
): IHumanPlan {
  const { route, hands }: IAutoMovieMotionHumanBase.IMeasureClimb = props;
  if (hands !== undefined && !(hands.includes("left") && hands.includes("right")))
    throw unsupported("hands", hands, "the staged courses require both hands");
  const { offset }: IAutoMovieMotionHumanActionContext = context;
  const at: IAutoMovieMotionHumanActionContext = { ...context, offset: offset + start };
  let source: IAutoMovieMotionHumanActionPlan;
  switch (route.type) {
    case "ladder": {
      const count: number = Math.abs(route.rungs);
      if (!(Number.isInteger(count) && count > 0))
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: "route.rungs", value: route.rungs,
          reason: "the course changes by a nonzero whole number of rungs",
          fix: "give a positive rung count for ascent or a negative count for descent",
        });
      const direction: IAutoMovieMotionHumanClimbLadder.Direction = route.rungs < 0 ? "down" : "up";
      if (route.landing === undefined) {
        if (direction === "down")
          return planHumanAction(
            prepareLadderDescent(at, route.ladder, HumanLadder(at, route.ladder), count, route.grips ?? "rungs"),
            at,
          );
        const course: ReturnType<typeof prepareLadderCourse> = prepareLadderCourse(
          at,
          route.ladder,
          HumanLadder(at, route.ladder),
          count,
          route.grips ?? "rungs",
        );
        const hang: IHumanPlan = planHumanHang(at, {
          phases: course.phases,
          stances: course.stances,
          braced: true,
        });
        const { still: _still, ...moving } = hang;
        return {
          ...moving,
          base: { kind: "hanging" },
          events: course.phases.events(),
          defaults: [...course.defaults, ...(hang.defaults ?? [])],
        };
      }
      if (route.landing.direction !== undefined && route.landing.direction !== direction)
        throw new AutoMovieMotionHumanRefusal({
          kind: "parameter", axis: "route.landing.direction", value: route.landing.direction,
          reason: "the landing direction and signed rung count disagree",
          fix: "match the landing direction to the sign of rungs",
        });
      const landing: IAutoMovieMotionHumanClimbLadder.ILanding = { ...route.landing, direction };
      source = planLadderAccess(
        { ...at, params: { ladder: route.ladder, rungs: count, landing } },
        HumanLadder(at, route.ladder),
        landing,
        route.grips,
      );
      break;
    }
    case "branches":
      source = planTreeClimb({
        ...at,
        params: route.to === "ground"
          ? { kind: "descend", tree: route.tree, branch: "entered", drop: false }
          : { kind: "climb", tree: route.tree, branch: route.to },
      });
      break;
    case "hands":
      return prepareBaseHandsCourse(at, route, horizon);
    case "rope":
      throw unsupported("route", route, "the available courses are ladder, branch and hand-over-hand travel");
  }
  return planHumanAction(source, at);
}

function arrivals(plan: IHumanPlan): number[] {
  return plan.contacts
    .filter(({ part, start }): boolean => start > 0 &&
      (part === "leftHand" || part === "rightHand" || part === "leftFoot" || part === "rightFoot"))
    .map(({ start }): number => start * plan.end)
    .sort((a, b): number => a - b);
}

function unsupported(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance", axis, value, reason,
    fix: "stage a two-handed ladder, branch or hand-over-hand course",
  });
}
