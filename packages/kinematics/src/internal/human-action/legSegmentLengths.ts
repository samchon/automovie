import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedBones as Bones,
  AutoMovieHumanSide as Side,
} from "@automovie/interface";

/**
 * Measure true thigh and calf link lengths directly from Euclidean joint
 * distances (`V.distance(hip, knee)` and `V.distance(knee, ankle)`), invariant
 * to whether the entered leg is straight or already bent.
 */
export function legSegmentLengths(
  bones: Bones,
  side: Side = "left",
): { readonly thigh: number; readonly calf: number; readonly total: number } | undefined {
  const hip = bones[Index[`${side}UpperLeg`]]?.worldPosition;
  const knee = bones[Index[`${side}LowerLeg`]]?.worldPosition;
  const ankle = bones[Index[`${side}Foot`]]?.worldPosition;
  if (!hip || !knee || !ankle) return undefined;
  const thigh: number = V.distance(hip, knee);
  const calf: number = V.distance(knee, ankle);
  const total: number = thigh + calf;
  if (thigh <= 0 || calf <= 0) return undefined;
  return { thigh, calf, total };
}
