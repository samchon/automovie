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
 * length, the cells are halved until its slope hardly changes in them. When no interior parameter is representable, keep the full cell and its
 * conservative bounds. A midpoint at the right knot would use the next piece.
 *
 * @reference [TOPP-RA](https://github.com/hungpham2511/toppra): adaptive timing grid refined where path slopes turn.
 */
export function timingGrid(
  tracks: readonly ITimingTrack[],
  from: number,
  to: number,
): readonly number[] {
  const knots: number[] = [
    from,
    ...tracks.flatMap(trackTurns).filter((knot: number): boolean => knot > from && knot < to),
  ]
    .sort((a: number, b: number): number => a - b)
    .filter((knot: number, at: number, all: readonly number[]): boolean => at === 0 || knot > all[at - 1]);
  knots.push(to);
  const lengths: readonly ITimingTrack[] = tracks.filter(
    ({ along }: ITimingTrack): boolean => along,
  );
  const uneven = (begin: number, end: number): boolean => lengths.some((
    track: ITimingTrack,
  ): boolean => {
    const piece: number = trackPiece(track.knots, begin);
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
        const middle: number = (begin + end) / 2;
        if (middle > begin && middle < end && uneven(begin, end))
          open.push(middle);
        else {
          if (end > begin) places.push(end);
          open.pop();
        }
      }
    }
  }
  return places;
}

/** Cells into which the whole way is divided at least. */
const CELLS = 100;

/**
 * Greatest difference of the slopes along a length in one cell, a share of the greatest.
 *
 * A cell has one acceleration of the parameter, so that along the length differs in it by
 * about this share.
 */
const SLOPE_SPREAD = 0.03;
