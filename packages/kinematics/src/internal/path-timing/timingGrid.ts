import type { IPlainRange } from "./IPlainRange";
import type { ITimingTrack } from "./ITimingTrack";
import { trackPiece } from "./trackPiece";
import { trackRanges } from "./trackRanges";
import { trackTurns } from "./trackTurns";

/**
 * Places between which the parameter has one acceleration.
 *
 * Every knot of a track and every place at which one turns back is among them. So one
 * cubic and one direction hold in each cell. Where the parameter runs unevenly along a
 * length, the cells are halved until its slope hardly changes in them. Slopes of 0 were
 * refused before, so the halving ends.
 *
 * @reference TOPP-RA 8a2a9252, python/toppra/interpolator.py, `propose_gridpoints`: at least 100 places, and more where the way asks for them. Departure: even cells between the knots and turning places of the curves, halved by the change of a slope.
 */
export function timingGrid(
  tracks: readonly ITimingTrack[],
  from: number,
  to: number,
): readonly number[] {
  const knots: number[] = [
    from,
    ...tracks.flatMap(trackTurns).filter((knot: number): boolean => knot > from + NEAREST_KNOTS && knot < to - NEAREST_KNOTS),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter((knot: number, at: number, all: readonly number[]): boolean => at === 0 || knot - all[at - 1] > NEAREST_KNOTS);
  knots.push(to);
  const lengths: readonly ITimingTrack[] = tracks.filter(
    ({ along }: ITimingTrack): boolean => along,
  );
  const uneven = (begin: number, end: number): boolean => lengths.some((
    track: ITimingTrack,
  ): boolean => {
    const piece: number = trackPiece(track.knots, (begin + end) / 2);
    const slopes: IPlainRange = trackRanges(track, piece, begin - track.knots[piece], end - track.knots[piece]).first;
    return slopes.greatest - slopes.least > SLOPE_SPREAD * slopes.greatest;
  });
  const places: number[] = [from];
  for (let at: number = 0; at < knots.length - 1; ++at) {
    const width: number = knots[at + 1] - knots[at];
    const count: number = Math.ceil(width * CELLS);
    for (let cell: number = 1; cell <= count; ++cell) {
      const open: number[] = [
        cell === count ? knots[at + 1] : knots[at] + (width * cell) / count,
      ];
      while (open.length > 0) {
        const begin: number = places[places.length - 1];
        const end: number = open[open.length - 1];
        if (uneven(begin, end)) open.push((begin + end) / 2);
        else {
          places.push(end);
          open.pop();
        }
      }
    }
  }
  return places;
}

/** Cells into which the whole way is divided at least. */
const CELLS = 100;

/** Shortest distance of two knots of the grid. */
const NEAREST_KNOTS = 1e-7;

/**
 * Greatest difference of the slopes along a length in one cell, a share of the greatest.
 *
 * A cell has one acceleration of the parameter, so that along the length differs in it by
 * about this share.
 */
const SLOPE_SPREAD = 0.03;
