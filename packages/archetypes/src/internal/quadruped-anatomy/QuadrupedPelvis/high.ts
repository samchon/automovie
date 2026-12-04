import type { IHip } from "./IHip";
import { search } from "./search";
import { lowest } from "./lowest";

/**
 * The highest root translation at which one turn of the pelvis within range
 * lets every hind reach its goal.
 * Parameter hips: Each hind's hip and constraint.
 * Returns: The bound, metres; negative infinity when no turn lets them all
 * reach.
 */
export function high(hips: readonly IHip[]): number {
  const best: number = search(hips, 0);
  return lowest(hips, best, 0, false);
}
