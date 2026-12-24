import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { ITimingTrack } from "./ITimingTrack";

/** Parameters at which a track begins another piece or turns back, in rising order. */
export function trackTurns(
  { along, knots, cubics }: ITimingTrack,
): readonly number[] {
  const turns: number[] = [];
  for (let piece: number = 0; piece < knots.length - 1; ++piece) {
    if (piece > 0) turns.push(knots[piece]);
    if (along) continue;
    const length: number = knots[piece + 1] - knots[piece];
    for (
      const turn of
      AutoMovieGeometryCubicPieceOperations.cubicTurns(cubics, 4 * piece, 0, length)
    )
      turns.push(knots[piece] + turn);
  }
  return turns;
}
