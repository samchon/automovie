import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_BONES_CHEST } from "../body-kinematics/HUMAN_BONES_CHEST";
import { prepareResolveHumanTrunk } from "../trunk-pose/prepareResolveHumanTrunk";

/**
 * Prepare a fixed chest frame for several points carried with a movement.
 * Parameter body: The unchanged body whose trunk carries the points.
 * Parameter standing: The unchanged posture where each source point was authored.
 * Returns: A current-posture reader; each call reads its chest once and
 * returns a point transform from the original world frame to the current
 * world frame.
 */
export function prepareHumanPlacedCarryFrom(
  body: IAutoMovieMotionHumanBody,
  standing: IAutoMovieMotionHumanPosture,
): (
  posture: IAutoMovieMotionHumanPosture,
) => (point: IAutoMovieVector3) => IAutoMovieVector3 {
  const trunk: ReturnType<typeof prepareResolveHumanTrunk> =
    prepareResolveHumanTrunk(body, HUMAN_BONES_CHEST);
  const from: IAutoMovieResolvedBone =
    trunk(standing)[AutoMovieCoreBoneIndex.chest]!;
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    from.worldRotation,
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
  ): ((point: IAutoMovieVector3) => IAutoMovieVector3) => {
    const to: IAutoMovieResolvedBone =
      trunk(posture)[AutoMovieCoreBoneIndex.chest]!;
    const rotation: IAutoMovieQuaternion = AutoMovieCoreQuaternion.multiply(
      to.worldRotation,
      inverse,
    );
    return (point: IAutoMovieVector3): IAutoMovieVector3 =>
      AutoMovieCoreVector3.add(
        to.worldPosition,
        AutoMovieCoreQuaternion.rotateVector(
          rotation,
          AutoMovieCoreVector3.subtract(point, from.worldPosition),
        ),
      );
  };
}
