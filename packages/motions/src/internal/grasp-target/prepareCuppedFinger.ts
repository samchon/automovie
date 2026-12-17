import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieCurlChainUntilContact,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Start a power curl around a ball with the middle and distal joints bent.
 * A straight finger can touch the sphere at its tip and stop before either
 * interphalangeal joint has wrapped, leaving the distal link below the ball.
 * For a link of length L tangent at its midpoint, each half subtends
 * atan((L / 2) / (R + r)) at the sphere centre, where r is the link radius.
 * The two adjacent half angles give a starting turn at their joint. Actual
 * contact still comes from the constrained curl against all the colliders.
 */
export function prepareCuppedFinger(
  body: IAutoMovieMotionHumanBody,
  chain: IAutoMovieCurlChainUntilContact.IChain,
): (
  joints: IAutoMovieMotionHumanPosture["joints"],
  radius: number,
) => IAutoMovieMotionHumanPosture["joints"] {
  const middle = chain.bones[1]!;
  const distal = chain.bones[2]!;
  const pivot = body.rest[AutoMovieCoreBoneIndex[middle]]!;
  const proximalLength = AutoMovieCoreVector3.distance(
    body.rest[AutoMovieCoreBoneIndex[chain.bones[0]!]]!,
    pivot,
  );
  const middleLength = AutoMovieCoreVector3.distance(
    pivot,
    body.rest[AutoMovieCoreBoneIndex[distal]]!,
  );
  const distalLength = AutoMovieCoreVector3.length(chain.tip);
  const pip = AutoMovieCoreKinematics.prepareClampJointToSkeletonOf(
    middle,
    body.skeleton,
  );
  const dip = AutoMovieCoreKinematics.prepareClampJointToSkeletonOf(
    distal,
    body.skeleton,
  );
  return (joints, radius) => {
    if (joints[middle] !== undefined || joints[distal] !== undefined)
      return joints;
    const half = (length: number, index: number): number =>
      Math.atan2(length / 2, radius + chain.radii[index]!) * 180 / Math.PI;
    const between: number = half(middleLength, 1);
    return {
      ...joints,
      [middle]: [pip({
        bone: middle, flexion: half(proximalLength, 0) + between, abduction: 0, twist: 0,
      }).flexion ?? 0, 0, 0],
      [distal]: [dip({
        bone: distal, flexion: between + half(distalLength, 2), abduction: 0, twist: 0,
      }).flexion ?? 0, 0, 0],
    };
  };
}
