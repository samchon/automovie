import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { IPlainRange } from "./IPlainRange";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { limitShareRange } from "./limitShareRange";
import { reachedSpans } from "./reachedSpans";
import { timingCells } from "./timingCells";
import { trackLimits } from "./trackLimits";

/**
 * Stretches in which a limit is reached, in order of time for each track.
 *
 * It tells an author what makes a way slow. No limit is kept by it.
 */
export function limitedSpans(
  pieces: Pick<ITimingPieces, "times" | "coefficients">,
  tracks: readonly ITimingTrack[],
): readonly AutoMovieKinematicsPathTiming.ILimited[] {
  const spans: AutoMovieKinematicsPathTiming.ILimited[] = [];
  for (const track of tracks) {
    const cells = timingCells(pieces, track);
    for (const by of trackLimits(track))
      for (const cell of cells) {
        const cubic: Float64Array = Float64Array.from(
          pieces.coefficients.slice(4 * cell.piece, 4 * cell.piece + 4),
        );
        const width: number = (cell.to - cell.from) * END_TOLERANCE;
        const begin: number = pieces.times[cell.piece];
        const reached: readonly IPlainRange[] = reachedSpans(
          (from: number, to: number): IPlainRange =>
            limitShareRange(track, cell, by, cubic, from, to),
          cell.from,
          cell.to,
          width,
        );
        for (const { least, greatest } of reached) {
          const last: AutoMovieKinematicsPathTiming.ILimited | undefined = spans.at(
            -1,
          );
          if (
            last !== undefined &&
            last.track === track.index &&
            last.by === by &&
            begin + least - last.interval.end <= width
          )
            spans[spans.length -
              1] =
              { ...last, interval: { start: last.interval.start, end: begin + greatest } };
          else if (greatest > least)
            spans.push({ interval: { start: begin + least, end: begin + greatest }, track: track.index, by });
        }
      }
  }
  return spans;
}

/** Width to which the ends of a stretch are found, a share of a cell. */
const END_TOLERANCE = 1e-6;
