import type { IPlantCandidateScore } from "./IPlantCandidateScore";
import { plantResidualBucket } from "./plantResidualBucket";

/**
 * Residual buckets are ordered first; continuity breaks equivalent pins.
 */
export function comparePlantCandidate(
  left: IPlantCandidateScore,
  right: IPlantCandidateScore,
): number {
  const residualOrder: number =
    plantResidualBucket(left.residual) - plantResidualBucket(right.residual);
  if (residualOrder !== 0) return residualOrder;
  const continuityOrder: number = left.continuity() - right.continuity();
  return continuityOrder === 0
    ? left.residual - right.residual
    : continuityOrder;
}
