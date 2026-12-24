import { smoothHumanRelief } from "../skin-relief/smoothHumanRelief";

/**
 * Share of the pale half moon at the root of a nail, at a place of
 * `placeHumanNails`. Its border bends the way the free one does.
 *
 * @param root Place past the arc at the root of the nail.
 * @param side Square of the place across the nail.
 */
export function weighHumanNailMoon(root: number, side: number): number {
  return 1 - smoothHumanRelief(MOON - SOFT, MOON + SOFT, root + MOON * side);
}

/** ESTIMATE: height of the half moon in the middle, as a share of the nail's length. */
const MOON: number = 0.18;

/** Own: half of the length over which the half moon ends. */
const SOFT: number = 0.035;
