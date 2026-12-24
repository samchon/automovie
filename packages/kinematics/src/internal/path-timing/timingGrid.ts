import type { ITimingTrack } from "./ITimingTrack";
import { trackTurns } from "./trackTurns";

/** Cells into which the whole way is divided at least. */
const CELLS = 100;

/** Shortest distance of two knots of the grid. */
const NEAREST_KNOTS = 1e-7;

/**
 * Places between which the parameter has one acceleration.
 *
 * Every knot of a track and every place at which one turns back is among them. So one
 * cubic and one direction hold in each cell.
 *
 * @reference TOPP-RA 8a2a9252, python/toppra/interpolator.py, `propose_gridpoints`: at least 100 places. Departure: even cells between the knots and turning places of the curves.
 */
export function timingGrid(tracks: readonly ITimingTrack[], from: number, to: number): readonly number[] {
  const knots: number[] = [
    from,
    ...tracks.flatMap(trackTurns).filter((knot: number): boolean => knot > from + NEAREST_KNOTS && knot < to - NEAREST_KNOTS),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter((knot: number, at: number, all: readonly number[]): boolean => at === 0 || knot - all[at - 1] > NEAREST_KNOTS);
  knots.push(to);
  const places: number[] = [from];
  for (let at: number = 0; at < knots.length - 1; ++at) {
    const width: number = knots[at + 1] - knots[at];
    const count: number = Math.ceil(width * CELLS);
    for (let cell: number = 1; cell < count; ++cell) places.push(knots[at] + (width * cell) / count);
    places.push(knots[at + 1]);
  }
  return places;
}
