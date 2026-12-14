import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IReading } from "../foot-support/IReading";

/**
 * Test a balance request against its fixed contacts.
 *
 * A leg fitted toward an unreachable target stops at its reach limit. Keep
 * the displayed sole's bearing shape but measure it around the requested
 * pivot so that a missed plant cannot move the support under the body.
 */
export function plantedBearingPoints(
  posture: IAutoMovieMotionHumanPosture,
  bones: IAutoMovieResolvedBones,
  feet: IReading,
  sides: readonly AutoMovieHumanSide[] = ["left", "right"],
): IAutoMovieVector3[] {
  return sides.flatMap((side: AutoMovieHumanSide): IAutoMovieVector3[] => {
    const points: IAutoMovieVector3[] = feet.base([side]);
    const goal: IAutoMovieHumanLimbGoal | undefined = posture.limbs[`${side}Leg`];
    if (!goal?.planted || goal.on !== undefined) return points;
    const foot: IAutoMovieResolvedBone = bones[AutoMovieCoreBoneIndex[`${side}Foot`]]!;
    let delta: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(goal.point, foot.worldPosition);
    if (goal.contact !== undefined && goal.rotation !== undefined)
      delta = AutoMovieCoreVector3.add(delta, AutoMovieCoreVector3.subtract(
        AutoMovieCoreQuaternion.rotateVector(goal.rotation, goal.contact),
        AutoMovieCoreQuaternion.rotateVector(foot.worldRotation, goal.contact),
      ));
    return points.map((point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(point, delta),
    );
  });
}
