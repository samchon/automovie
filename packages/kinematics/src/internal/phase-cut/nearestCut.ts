/** Share of the tolerance that the rounding of the times may take from an interval. */
const ROUNDING_SHARE = 1 / 512;

/**
 * Seconds between two moments from which on they are two cuts.
 *
 * The times keep a bound of one tolerance to a 1024th of it. So an interval that is as
 * long as the tolerance never falls into one group.
 */
export function nearestCut(tolerance: number): number {
  return tolerance * (1 - ROUNDING_SHARE);
}
