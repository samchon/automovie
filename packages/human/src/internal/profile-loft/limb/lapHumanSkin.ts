import { smoothHumanShare } from "./smoothHumanShare";

/**
 * Two parts that are one skin change places over a lap: one goes under it while
 * the other comes up from this depth. Where both are half under, the union of
 * the lids, the lips and the head fills what is missing, a quarter of its radius
 * of 1 mm. The two would meet in a ragged line if they lay in one another.
 */
const DEPTH: number = 0.6;

/** How far a skin lies under the common one after a share of the lap, in millimetres. */
export function lapHumanSkin(share: number): number {
  return DEPTH * smoothHumanShare(share);
}
