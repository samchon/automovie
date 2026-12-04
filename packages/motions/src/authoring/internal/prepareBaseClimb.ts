import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanSupportCarry } from "../../carrier/internal/HumanSupportCarry";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { prepareHumanPlan } from "../../internal/action-preparation/prepareHumanPlan";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBaseClimbCourse as IClimbPlan } from "../../internal/climbing/IBaseClimbCourse";
import { prepareBaseClimbCourse as prepareCourse } from "../../internal/action-preparation/prepareBaseClimbCourse";
import { readBaseClimbArrivals as arrivals } from "../../internal/climbing/readBaseClimbArrivals";
import { retimeBasePhasePlan } from "../../internal/phase-clock/retimeBasePhasePlan";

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
  const plan: IClimbPlan = prepareCourse(context, props, start, horizon);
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
  const retimed: IHumanPlan = retimeBasePhasePlan(
    plan,
    [
      { time: start, source: 0 },
      { time: end, source: plan.end },
    ],
    props.phases.end,
    events,
  );
  const part: IAutoMovieMotionHumanPreparedPart = prepareHumanPlan(
    plan.anchorVelocity === undefined
      ? retimed
      : carryCourse(retimed, plan.anchorVelocity),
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

/** The bar follows film seconds, including both holds outside the course. */
function carryCourse(plan: IHumanPlan, velocity: IAutoMovieVector3): IHumanPlan {
  const { still: _still, legsStill: _legsStill, ...moving } = plan;
  const turn = AutoMovieEngineQuaternion.identity();
  return {
    ...moving,
    ...HumanSupportCarry.transformPosture(plan, (posture, t) => {
      const delta = AutoMovieEngineVector3.scale(velocity, t);
      return HumanSupportCarry.posture({
        point: (point) => AutoMovieEngineVector3.add(point, delta),
        turn, yaw: 0,
      }, posture);
    }),
  };
}
