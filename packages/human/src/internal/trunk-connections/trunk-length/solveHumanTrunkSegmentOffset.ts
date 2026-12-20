import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * Solve a trunk or neck segment's parent-frame offset vector at target
 * Euclidean length `targetLengthMm` while preserving its component transverse
 * to the trunk path direction `localTangent` (`Derived` orthogonal decomposition).
 *
 * Mathematical basis (`Derived`):
 * - Decompose `offset = v_parallel + v_perp` where `v_parallel = (offset . t) t`
 *   and `v_perp = offset - v_parallel`.
 * - Holding `v_perp` invariant so a taller trunk does not introduce spurious
 *   sagittal lean, the new axial component is `sqrt(L^2 - ||v_perp||^2) t`.
 * - Refuses `targetLengthMm <= ||v_perp||` because no real axial component
 *   achieves that Euclidean length.
 */
export function solveHumanTrunkSegmentOffset(
  segmentName: string,
  offset: Readonly<AutoMovieVector3Tuple>,
  localTangent: Readonly<AutoMovieVector3Tuple>,
  targetLengthMm: number,
): AutoMovieVector3Tuple {
  if (targetLengthMm <= 0)
    throw new Error(segmentName + " length must be positive");
  const tangent: AutoMovieVector3Tuple = humanSegmentFrameUnit(localTangent);
  const offsetTuple: AutoMovieVector3Tuple = [offset[0], offset[1], offset[2]];
  const along: number = AutoMovieGeometrySolidVector.dot(offsetTuple, tangent);
  const square: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(
    offsetTuple,
    AutoMovieGeometrySolidVector.scale(tangent, along),
  );
  const across: number = AutoMovieGeometrySolidVector.dot(square, square);
  if (targetLengthMm * targetLengthMm <= across)
    throw new Error(
      segmentName +
        " length " +
        targetLengthMm +
        " mm is shorter than its offset square to the trunk path",
    );
  const next: number = Math.sqrt(targetLengthMm * targetLengthMm - across);
  return next === along
    ? offsetTuple
    : AutoMovieGeometrySolidVector.add(
        square,
        AutoMovieGeometrySolidVector.scale(tangent, next),
      );
}
