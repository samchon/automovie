import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Share of the pale half moon at the root of a nail, at a place of
 * `placeHumanNails`. Its border bends the way the free one does. It is measured
 * along the nail and not from the arc at its root, which runs up the sides of a
 * nail with a narrow root and would take the moon with it.
 *
 * @param place Place from the root to the free border.
 * @param side Square of the place across the nail.
 */
export function weighHumanNailMoon(place: number, side: number): number {
  return 1 - AutoMovieGeometryUnitStepOperations.smoothstepBetween(MOON - SOFT, MOON + SOFT, place + MOON * side);
}

/** ESTIMATE: height of the half moon in the middle, as a share of the nail's length. */
const MOON: number = 0.18;

/** Own: half of the length over which the half moon ends. */
const SOFT: number = 0.035;
