import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";
import { searchQuadrupedPelvis } from "./searchQuadrupedPelvis";

/**
 * The highest root translation at which one turn of the pelvis within range
 * lets every hind reach its goal.
 * @param hips Each hind's hip and constraint.
 * @returns The bound, metres; negative infinity when no turn lets them all
 * reach.
 */
export function highQuadrupedPelvis(hips: readonly IQuadrupedPelvisHip[]): number {
  const best: number = searchQuadrupedPelvis(hips, 0);
  return lowestQuadrupedPelvis(hips, best, 0, false);
}
