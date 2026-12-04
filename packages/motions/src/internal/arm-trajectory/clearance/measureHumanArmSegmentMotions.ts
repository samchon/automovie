import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieQuaternion } from "@automovie/interface";
import type { IHumanArmMotionBoundChain } from "./IHumanArmMotionBoundChain";
import type { IHumanArmSegmentMotion } from "./IHumanArmSegmentMotion";

/**
 * Each segment's rigid motion between two chains: its joint's travel and
 * its rotation's chord, the upper arm's, the forearm's and the hand's.
 * Parameter from: One chain.
 * Parameter to: The other.
 * Returns: The three motions.
 */
export function measureHumanArmSegmentMotions(
  from: IHumanArmMotionBoundChain,
  to: IHumanArmMotionBoundChain,
): [IHumanArmSegmentMotion, IHumanArmSegmentMotion, IHumanArmSegmentMotion] {
  return [
    {
      travel: AutoMovieEngineVector3.distance(from.shoulder, to.shoulder),
      chord: chord(from.upper, to.upper),
    },
    {
      travel: AutoMovieEngineVector3.distance(from.elbow, to.elbow),
      chord: chord(from.lower, to.lower),
    },
    {
      travel: AutoMovieEngineVector3.distance(from.wrist, to.wrist),
      chord: chord(from.hand, to.hand),
    },
  ];
}

/**
 * The chord a point at unit distance travels between two rotations: twice the
 * sine of half their angle, `cos(theta / 2)` being their quaternions' dot
 * product (either sign) over their norms.
 */
function chord(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  const dot: number = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
  const norms: number =
    (a.x * a.x + a.y * a.y + a.z * a.z + a.w * a.w) *
    (b.x * b.x + b.y * b.y + b.z * b.z + b.w * b.w);
  return 2 * Math.sqrt(Math.max(0, 1 - (dot * dot) / norms));
}
