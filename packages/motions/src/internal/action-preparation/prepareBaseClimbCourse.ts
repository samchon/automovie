import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbLadder,
  IAutoMovieResult,
} from "@automovie/interface";

import { HumanLadder } from "../climbing/HumanLadder";
import type { IBaseClimbCourse as IClimbPlan } from "../climbing/IBaseClimbCourse";
import { planTreeClimb } from "../climbing/planTreeClimb";
import { prepareLadderCourse } from "../climbing/prepareLadderCourse";
import { prepareLadderDescent } from "../climbing/prepareLadderDescent";
import { noHumanMotionValue } from "../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { prepareBaseRopeCourse } from "../jump-rope/prepareBaseRopeCourse";
import { planLadderAccess } from "../support-contacts/planLadderAccess";
import { planHumanHang } from "../suspension-exercise/planHumanHang";
import type { IHumanPlan } from "./IHumanPlan";
import { planHumanAction } from "./planHumanAction";
import { prepareBaseHandsCourse } from "./prepareBaseHandsCourse";

/** Bind the fixed geometry and use the existing access or branch course. */
function prepareCourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
  start: number,
  horizon?: number,
): IAutoMovieResult<IClimbPlan, IAutoMovieMotionError, IClimbPlan | null> {
  const { route, hands }: IAutoMovieMotionHumanBase.IMeasureClimb = props;
  if (route.type !== "rope" && hands !== undefined && !(hands.includes("left") && hands.includes("right")))
    return refuseHumanMotion({
      kind: "affordance", axis: "hands", value: hands,
      reason: "the staged courses require both hands",
      fix: "stage a two-handed ladder, branch or hand-over-hand course",
    });
  const { offset }: IAutoMovieMotionHumanActionContext = context;
  const at: IAutoMovieMotionHumanActionContext = {
    ...context,
    offset: offset + start,
  };
  switch (route.type) {
    case "ladder": {
      const count: number = Math.abs(route.rungs);
      if (!(Number.isInteger(count) && count > 0))
        return refuseHumanMotion({
          kind: "parameter", axis: "route.rungs", value: route.rungs,
          reason: "the course changes by a nonzero whole number of rungs",
          fix: "give a positive rung count for ascent or a negative count for descent",
        });
      const direction: IAutoMovieMotionHumanClimbLadder.Direction = route.rungs < 0
        ? "down"
        : "up";
      if (route.landing === undefined) {
        const read: ReturnType<typeof readHumanValidation<IAutoMovieResult<IClimbPlan, IAutoMovieMotionError, IClimbPlan | null>>> = readHumanValidation(at, (): IAutoMovieResult<IClimbPlan, IAutoMovieMotionError, IClimbPlan | null> => {
          if (direction === "down") return { success: true, value: planHumanAction(
            prepareLadderDescent(at, route.ladder, HumanLadder(at, route.ladder), count, route.grips ?? "rungs"),
            at,
          ) };
          const course: ReturnType<typeof prepareLadderCourse> = prepareLadderCourse(
            at,
            route.ladder,
            HumanLadder(at, route.ladder),
            count,
            route.grips ?? "rungs",
          );
          const prepared: ReturnType<typeof planHumanHang> = planHumanHang(at, {
            phases: course.phases,
            stances: course.stances,
            braced: true,
          });
          if (!prepared.success) return prepared;
          const hang: IHumanPlan = prepared.value;
          const { still: _still, ...moving } = hang;
          const value: IClimbPlan = {
            ...moving,
            base: { kind: "hanging" },
            events: course.phases.events(),
            defaults: [...course.defaults, ...(hang.defaults ?? [])],
          };
          return { ...prepared, value };
        });
        return read.success ? read.value : read;
      }
      if (route.landing.direction !== undefined && route.landing.direction !== direction)
        return refuseHumanMotion({
          kind: "parameter", axis: "route.landing.direction", value: route.landing.direction,
          reason: "the landing direction and signed rung count disagree",
          fix: "match the landing direction to the sign of rungs",
        });
      const landing: IAutoMovieMotionHumanClimbLadder.ILanding = {
        ...route.landing,
        direction,
      };
      const prepared = readHumanValidation(at, () => planLadderAccess(
        { ...at, params: { ladder: route.ladder, rungs: count, landing } },
        HumanLadder(at, route.ladder),
        landing,
        route.grips,
      ));
      if (!prepared.success) return prepared;
      return carry(prepared.value);
    }
    case "branches": {
      const prepared: ReturnType<typeof readHumanValidation<ReturnType<typeof planTreeClimb>>> = readHumanValidation(at, () => planTreeClimb({
        ...at,
        params: route.to === "ground"
          ? { kind: "descend", tree: route.tree, branch: "entered", drop: false }
          : { kind: "climb", tree: route.tree, branch: route.to },
      }));
      return prepared.success ? carry(prepared.value) : prepared;
    }
    case "hands": {
      const course = readHumanValidation(at, () => prepareBaseHandsCourse(at, route, horizon));
      return course.success ? course.value : course;
    }
    case "rope": {
      const course: ReturnType<typeof readHumanValidation<ReturnType<typeof prepareBaseRopeCourse>>> = readHumanValidation(at, () => prepareBaseRopeCourse(
        context,
        route,
        hands ?? ["left", "right"],
        start,
        horizon,
      ));
      return course.success ? course.value : course;
    }
  }

  function carry(source: ReturnType<typeof planLadderAccess>): IAutoMovieResult<IClimbPlan, IAutoMovieMotionError, IClimbPlan | null> {
    const action: typeof source.value = source.value;
    if (action === null) return noHumanMotionValue(source);
    const placed: ReturnType<typeof readHumanValidation<ReturnType<typeof planHumanAction>>> = readHumanValidation(at, () => planHumanAction(action, at));
    if (!placed.success)
      return source.success
        ? { ...placed, ...(source.warnings === undefined ? {} : { warnings: source.warnings }) }
        : { ...source, value: null, errors: [...source.errors, ...placed.errors] };
    return { ...source, value: placed.value };
  }
}

export { prepareCourse as prepareBaseClimbCourse };
