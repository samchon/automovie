import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedLimb,
  IAutoMoviePose,
} from "@automovie/interface";

import type { IPreparedLimbGoal } from "../prepared-track-sampling/IPreparedLimbGoal";
import type { IHumanGoalKey } from "../prepared-tracks/IHumanGoalKey";
import type { IHumanShownGoalKey } from "../prepared-tracks/IHumanShownGoalKey";
import { prepareHumanCurve } from "../prepared-tracks/prepareHumanCurve";
import { prepareReadHumanGoalLimb } from "./prepareReadHumanGoalLimb";
import { unwrapHumanAngle } from "./unwrapHumanAngle";

/**
 * One limb's frames at key postures, as they are displayed, as a limb track in
 * the world or in the bone its goal is attached to.
 */
export function prepareHumanGoalLimb(
  context: IAutoMovieMotionHumanActionContext,
  limb: AutoMovieHumanLimb,
  on: AutoMovieHumanoidBone | undefined,
  keys: readonly IHumanShownGoalKey[],
  start: number,
  end: number,
): IAutoMovieMotionHumanPreparedLimb {
  const read: (pose: IAutoMoviePose) => IPreparedLimbGoal =
    prepareReadHumanGoalLimb(context, limb, on);
  const goals: readonly IGoal[] = keys.map(
    ({ type, time, pose }: IHumanShownGoalKey): IGoal => ({
      ...read(pose),
      type,
      time,
    }),
  );
  const first: IGoal = goals[0]!;
  return {
    type: "limb",
    limb,
    start,
    end,
    ...(on === undefined ? {} : { on }),
    position: prepareHumanCurve({
      type: "vector",
      keys: goals.map(
        ({
          type,
          time,
          position,
        }: IGoal): AutoMovieEngineMotionKeyCurve.IVectorKey => ({
          type,
          time,
          value: position,
        }),
      ),
    }),
    rotation: prepareHumanCurve({
      type: "rotation",
      keys: goals.map(
        ({
          type,
          time,
          rotation,
        }: IGoal): AutoMovieEngineMotionKeyCurve.IRotationKey => ({
          type,
          time,
          value: rotation,
        }),
      ),
    }),
    swivel: prepareHumanCurve({
      type: "scalar",
      keys: goals.map(
        ({
          type,
          time,
          swivel,
        }: IGoal): AutoMovieEngineMotionKeyCurve.IKey => ({
          type,
          time,
          value: unwrapHumanAngle(first.swivel, swivel),
        }),
      ),
    }),
    twist: prepareHumanCurve({
      type: "scalar",
      keys: goals.map(
        ({ type, time, twist }: IGoal): AutoMovieEngineMotionKeyCurve.IKey => ({
          type,
          time,
          value: unwrapHumanAngle(first.twist, twist),
        }),
      ),
    }),
  };
}

/**
 * The limb's goal at a key.
 */
interface IGoal
  extends IPreparedLimbGoal, Pick<IHumanGoalKey, "type" | "time"> {}
