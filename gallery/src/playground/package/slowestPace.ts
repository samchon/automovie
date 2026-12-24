import type { AutoMovieMotionQuadrupedGait } from "@automovie/motions";

/**
 * The slowest speed at which a gait table times an animal, in metres per second.
 *
 * A table of one measured speed admits no other, so a route on it cruises at this speed.
 *
 * @param table The animal's gaits.
 * @param withers The animal's height in metres, the table's own when absent.
 * @returns The speed of the first row of the slowest gait, at that height.
 */
export function slowestPace(
  table: AutoMovieMotionQuadrupedGait.ITable,
  withers: number = table.reference,
): number {
  const measured: number | undefined = table.gaits[table.order[0]!]?.rows[0]?.speed;
  if (measured === undefined) throw new Error("The gait table has no measured speed.");
  return table.scaling === "absolute" ? measured : measured * Math.sqrt(withers / table.reference);
}
