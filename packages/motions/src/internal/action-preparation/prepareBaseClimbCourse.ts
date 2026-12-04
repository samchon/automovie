import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanClimbLadder,
} from "@automovie/interface";

import { HumanLadder } from "../../climbing/internal/HumanLadder";
import { planLadderAccess } from "../../climbing/internal/planLadderAccess";
import { planTreeClimb } from "../../climbing/internal/planTreeClimb";
import { prepareLadderCourse } from "../../climbing/internal/prepareLadderCourse";
import { prepareLadderDescent } from "../../climbing/internal/prepareLadderDescent";
import { planHumanHang } from "../suspension-exercise/planHumanHang";
import type { IHumanPlan } from "../../internal/action-preparation/IHumanPlan";
import { planHumanAction } from "../../internal/action-preparation/planHumanAction";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IBaseClimbCourse as IClimbPlan } from "../climbing/IBaseClimbCourse";
import { prepareBaseHandsCourse } from "../../authoring/internal/prepareBaseHandsCourse";
import { prepareBaseRopeCourse } from "../../authoring/internal/prepareBaseRopeCourse";

/** Bind the fixed geometry and use the existing access or branch course. */
function prepareCourse(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanBase.IMeasureClimb,
  start: number,
  horizon?: number,
): IClimbPlan {
  const { route, hands }: IAutoMovieMotionHumanBase.IMeasureClimb = props;
  if (route.type !== "rope" && hands !== undefined && !(hands.includes("left") && hands.includes("right")))
    throw unsupported("hands", hands, "the staged courses require both hands");
  const { offset }: IAutoMovieMotionHumanActionContext = context;
  const at: IAutoMovieMotionHumanActionContext = {
    ...context,
    offset: offset + start,
  };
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
      const direction: IAutoMovieMotionHumanClimbLadder.Direction = route.rungs < 0
        ? "down"
        : "up";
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
      const landing: IAutoMovieMotionHumanClimbLadder.ILanding = {
        ...route.landing,
        direction,
      };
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
      return prepareBaseRopeCourse(
        context,
        route,
        hands ?? ["left", "right"],
        start,
        horizon,
      );
  }
  return planHumanAction(source, at);
}

function unsupported(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage a two-handed ladder, branch or hand-over-hand course",
  });
}

export { prepareCourse as prepareBaseClimbCourse };
