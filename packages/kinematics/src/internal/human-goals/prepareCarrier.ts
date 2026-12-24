import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal as Goal,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { goalFrame } from "./goalFrame";

export function prepareCarrier(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "limb" }>["props"],
  choice: string | undefined,
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action, instants } = row;
  const { limb, on, alternatives } = props;
  const start = instants.find((item) => item.name === props.start)?.filmSecond;
  const end = instants.find((item) => item.name === props.end)?.filmSecond;
  if (start === undefined || end === undefined || start > end)
    return motionFailure("motion.goal", "timing", action, "ordered limb anchors",
      "The goal has no ordered window.", [action, limb]);
  const { supports, clear, restsOwn, ...goal } = choice !== undefined && alternatives
    ? alternatives.goals[choice]!
    : props.goal;
  if (
    clear?.length ||
    supports?.length ||
    restsOwn?.length ||
    goal.clearance !== undefined
  )
    return motionFailure("motion.goal", "service", limb, "a certified contact and clearance interval",
      "The fit cannot certify the requested support or excluded collisions.", [action, limb]);
  if (
    goal.freedom ||
    goal.elbow ||
    goal.bendPlaced ||
    (goal.limits?.length &&
    !goal.rotation)
  )
    return motionFailure("motion.goal", "service", limb, "a supported limb fit",
      "The fit cannot satisfy the requested bend, freedom or unrotated limits.", [action, limb]);
  if (goal.limits?.some(({ bound }) => !(bound >= 0 && bound < Infinity)))
    return motionFailure("motion.goal", "range", limb, "finite nonnegative material bounds",
      "A local contact tolerance is invalid.", [action, limb, "limits"]);
  const local: Goal = goal.touch ? { ...goal, reach: "exact" } : goal;
  // Drake a09e1934 math/rigid_transform.h:809-851, math/test/rigid_transform_test.cc:446-493.
  // Both points are carrier-local. The contact and limits remain wrist- or ankle-local.
  function place(frame: Frame): Goal {
    const point = Rigid.preparePoint(frame);
    return {
      ...local,
      point: point(local.point),
      bend: point(local.bend),
      ...(local.rotation ? { rotation: Q.multiply(frame.rotation, local.rotation) } : {}),
    };
  }
  const fixed = !on
    ? local
    : on.type === "world"
      ? place(on.transform)
      : undefined;
  return {
    success: true,
    value: {
      performer,
      action,
      limb,
      start,
      end: Math.min(end, row.interval.end),
      at(instant, owner) {
        if (fixed) return { success: true, value: fixed };
        const result = goalFrame(context, on!, instant, owner);
        return result.success
          ? { success: true, value: place(result.value) }
          : result;
      },
    },
  };
}
