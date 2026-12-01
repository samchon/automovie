import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../../perform/internal/IPreparedLimbGoal";
import type { IHumanGoalKey } from "./IHumanGoalKey";
import { prepareHumanCurve } from "./prepareHumanCurve";
import { readHumanGoalLimb } from "./readHumanGoalLimb";
import { unwrapHumanAngle } from "./unwrapHumanAngle";

/*
 * One limb's frames at key postures, as they are displayed, as a limb track in
 * the world or in the bone its goal is attached to.
 */
export function prepareHumanGoalLimb(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  on: AutoMovieHumanoidBone | undefined,
  keys: readonly IHumanGoalKey[],
  poses: readonly IAutoMoviePose[],
  from: number,
  to: number,
): IAutoMovieMotionHumanPreparedLimb {
  const goals: readonly IPreparedLimbGoal[] = poses.map(
    (pose: IAutoMoviePose): IPreparedLimbGoal =>
      readHumanGoalLimb(context, limb, on, pose),
  );
  return {
    type: "limb",
    limb,
    from,
    to,
    ...(on === undefined ? {} : { on }),
    position: prepareHumanCurve({
      type: "vector",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type: key.type,
          time: key.time,
          value: goals[i]!.position,
        }),
      ),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type: key.type,
          time: key.time,
          value: goals[i]!.rotation,
        }),
      ),
    }),
    swivel: prepareHumanCurve({
      type: "scalar",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: key.type,
          time: key.time,
          value: unwrapHumanAngle(goals[0]!.swivel, goals[i]!.swivel),
        }),
      ),
    }),
    twist: prepareHumanCurve({
      type: "scalar",
      keys: keys.map(
        (
          key: IHumanGoalKey,
          i: number,
        ): AutoMovieEngineMotionKeyCurve.IKey => ({
          type: key.type,
          time: key.time,
          value: unwrapHumanAngle(goals[0]!.twist, goals[i]!.twist),
        }),
      ),
    }),
  };
}
