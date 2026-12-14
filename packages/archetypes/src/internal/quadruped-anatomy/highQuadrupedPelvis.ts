import type { IQuadrupedPelvisHip } from "./IQuadrupedPelvisHip";
import { QUADRUPED_PELVIS_RANGE } from "./QUADRUPED_PELVIS_RANGE";
import { lowestQuadrupedPelvis } from "./lowestQuadrupedPelvis";
import { searchQuadrupedPelvis } from "./searchQuadrupedPelvis";

/**
 * The highest root translation at which one turn of the pelvis within range
 * lets every hind reach its goal.
 * @param hips Each hind's hip and constraint.
 * @param limit An independent upper bound on the root height, metres.
 * @returns The capped bound, metres; negative infinity when no turn lets them all
 * reach.
 */
export function highQuadrupedPelvis(
  hips: readonly IQuadrupedPelvisHip[],
  limit: number = Infinity,
): number {
  // A golden-section search approaches a limiting angle from inside
  // the arc. Include both exact endpoints, including a tangent contact.
  const neutral: number = lowestQuadrupedPelvis(hips, 0, 0, false);
  if (neutral >= limit) return limit;
  const half: number = (QUADRUPED_PELVIS_RANGE * Math.PI) / 360;
  const edge: number = Math.max(
    lowestQuadrupedPelvis(hips, -half, 0, false),
    lowestQuadrupedPelvis(hips, half, 0, false),
  );
  if (edge >= limit) return limit;
  const best: number = searchQuadrupedPelvis(hips, 0);
  return Math.min(
    limit,
    Math.max(neutral, edge, lowestQuadrupedPelvis(hips, best, 0, false)),
  );
}
