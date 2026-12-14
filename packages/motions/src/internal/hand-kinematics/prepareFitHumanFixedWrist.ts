import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResult,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { prepareHumanLimbGoalWorld } from "../limb-chain-placement/prepareHumanLimbGoalWorld";
import type { IFixedWrist } from "./IFixedWrist";

/**
 * Fit a fixed contact's wrist at its placed frame. The offset point and the
 * wrist attitude are both held, so the point-only contact re-aim cannot serve
 * this goal. Read the result from FK: an available two-bone correction, like
 * the clamped correction of ozz IKTwoBoneJob (744eb9d9), does not by itself
 * report a reached target.
 */
export function prepareFitHumanFixedWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  fit: ReturnType<typeof prepareFitHumanLimb> = prepareFitHumanLimb(
    body,
    `${side}Arm`,
  ),
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
  filmTime?: number,
) => IAutoMovieResult<IFixedWrist, IAutoMovieMotionError, null> {
  const limb = `${side}Arm` as const;
  const world: ReturnType<typeof prepareHumanLimbGoalWorld> = prepareHumanLimbGoalWorld(
    body,
    limb,
  );
  const hand = `${side}Hand` as const;
  const bone: number = AutoMovieEngineBoneIndex[hand];
  const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body, [
    hand,
  ]);
  return (
    pose: IAutoMoviePose,
    goal: IAutoMovieHumanLimbGoal,
    placed: readonly AutoMovieHumanSide[],
    filmTime?: number,
  ): IAutoMovieResult<IFixedWrist, IAutoMovieMotionError, null> => {
    const { contact: _pointOnly, ...wristGoal }: IAutoMovieHumanLimbGoal = world(
      pose,
      goal,
    );
    const result: ReturnType<typeof fit> = fit(
      pose,
      wristGoal,
      placed,
      undefined,
      undefined,
      filmTime,
    );
    if (!result.success) return result;
    const fitted: IAutoMovieSeededChainFit = result.value;
    const wrist: IAutoMovieResolvedBone = read(fitted.pose)[bone]!;
    const miss: number = AutoMovieEngineVector3.distance(
      wristGoal.point,
      wrist.worldPosition,
    );
    const degrees: number =
      wristGoal.rotation === undefined
        ? Infinity
        : (AutoMovieEngineQuaternion.angle(wristGoal.rotation, wrist.worldRotation) *
            180) /
          Math.PI;
    return { ...result, value: {
      fitted,
      miss,
      degrees,
      held:
        fitted.seed !== null &&
        (fitted.value?.overshoot ?? 0) === 0 &&
        miss <= AutoMovieEngineFilmTolerance.REFINEMENT &&
        degrees <= AutoMovieEngineRomTolerance,
    } };
  };
}
