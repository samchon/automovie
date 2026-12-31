import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * Share of a nail's bed at a place of `placeHumanNails`. The rest is the free
 * edge, which has no bed behind it. It is widest in the middle and runs out at
 * the corners, where the nail leaves the skin beside it.
 *
 * @param place Place from the root to the free border.
 * @param side Square of the place across the nail.
 */
export function weighHumanNailBed(place: number, side: number): number {
  return 1 -
    AutoMovieGeometryUnitStepOperations.smoothstepBetween(FREE - BLEND, FREE + BLEND, place - (1 - FREE) * side);
}

/** ESTIMATE: place at which a nail kept short leaves its bed, in its middle. */
const FREE: number = 0.92;

/** Own: half of the length over which the bed ends, 0.2 mm on a nail of 10 mm. */
const BLEND: number = 0.02;
