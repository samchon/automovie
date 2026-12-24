import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryMath,
} from "@automovie/geometry";

import type { ITimingCell } from "./ITimingCell";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { trackPiece } from "./trackPiece";
import { trackTurns } from "./trackTurns";

/** Cut a timing where a track begins another piece or turns back. */
export function timingCells(
  { times, coefficients }: Pick<ITimingPieces, "times" | "coefficients">,
  track: ITimingTrack,
): readonly ITimingCell[] {
  const { cubicRate, cubicValue }: typeof AutoMovieGeometryCubicPieceOperations = AutoMovieGeometryCubicPieceOperations;
  const turns: readonly number[] = trackTurns(track);
  const cells: ITimingCell[] = [];
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const cubic: Float64Array = Float64Array.from(
      coefficients.slice(4 * piece, 4 * piece + 4),
    );
    const length: number = times[piece + 1] - times[piece];
    const end: number = cubicValue(cubic, 0, length);
    const cuts: number[] = [0];
    for (const turn of turns)
      if (turn > cubic[0] && turn < end)
        cuts.push(AutoMovieGeometryMath.bracketedBisection(
          (second: number): boolean => cubicValue(cubic, 0, second) < turn, 0, length, length * SECOND_TOLERANCE,
        ));
    cuts.push(length);
    for (let i: number = 0; i < cuts.length - 1; ++i) {
      if (cuts[i + 1] <= cuts[i]) continue;
      const place: number = cubicValue(cubic, 0, (cuts[i] + cuts[i + 1]) / 2);
      const part: number = trackPiece(track.knots, place);
      cells.push({
        piece,
        part,
        rises: track.along || cubicRate(track.cubics, 4 * part, place - track.knots[part]) >= 0,
        from: cuts[i],
        to: cuts[i + 1],
      });
    }
  }
  return cells;
}

/** Width to which the second of a parameter is found, a share of the piece. */
const SECOND_TOLERANCE = 1e-12;
