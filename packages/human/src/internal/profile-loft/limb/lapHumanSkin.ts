import { AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";

/**
 * How far a skin lies under the common one after a share of the way over which it leaves it, in millimetres.
 *
 * Two parts that are one skin change places over a band in which both lie in it. Beyond the band each goes under the other.
 * It has to go so slowly that the sine of its angle stays under 0.17. The assembly then lets the parts take turns along the skin.
 * A steeper end counts as a crossing, which it rounds, and so shallow a crossing shows as a rim.
 */
export function lapHumanSkin(share: number): number {
  return DEPTH * AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, share);
}

/** A part counts as buried from half of the finer part's cell on, which is 0.18 to 0.33 mm on the lids and the lips. */
const DEPTH: number = 0.4;
