import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { AutoMovieKinematicsPathTiming } from "../../services/AutoMovieKinematicsPathTiming";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingTrack } from "./ITimingTrack";
import { limitShare } from "./limitShare";
import { timingCells } from "./timingCells";
import { trackLimits } from "./trackLimits";

/** Share of a limit from which it counts as reached. */
const REACHED = 0.999;

/** Width to which the ends of a stretch are found, a share of a cell. */
const END_TOLERANCE = 1e-6;

/** Number of places at which each cell is read before its greatest share is searched beside the best one. */
const PLACES = 9;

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
        const cubic: Float64Array = Float64Array.from(pieces.coefficients.slice(4 * cell.piece, 4 * cell.piece + 4));
        if (limitShare(track, cell, by, cubic, cell.from, cell.to) < REACHED) continue;
        const share = (second: number): number => limitShare(track, cell, by, cubic, second, second);
        const seconds: number[] = Array.from({ length: PLACES }, (_, at: number): number =>
          cell.from + ((cell.to - cell.from) * at) / (PLACES - 1));
        const width: number = (cell.to - cell.from) * END_TOLERANCE;
        const best: number = seconds.reduce((one: number, second: number): number => (share(second) > share(one) ? second : one));
        const step: number = (cell.to - cell.from) / (PLACES - 1);
        const found = AutoMovieGeometryMath.bracketedMinimum(
          (second: number): number => -share(second), Math.max(cell.from, best - step), Math.min(cell.to, best + step), width,
        );
        const top: number = -found.value > share(best) ? found.at : best;
        if (share(top) < REACHED) continue;
        const reached = (second: number): boolean => share(second) >= REACHED;
        const start: number = reached(cell.from) ? cell.from : AutoMovieGeometryMath.bracketedBisection(reached, top, cell.from, width, "lower");
        const end: number = reached(cell.to) ? cell.to : AutoMovieGeometryMath.bracketedBisection(reached, top, cell.to, width, "lower");
        const begin: number = pieces.times[cell.piece];
        const last: AutoMovieKinematicsPathTiming.ILimited | undefined = spans.at(-1);
        if (last !== undefined && last.track === track.index && last.by === by && begin + start - last.interval.end <= width)
          spans[spans.length - 1] = { ...last, interval: { start: last.interval.start, end: begin + end } };
        else if (end > start) spans.push({ interval: { start: begin + start, end: begin + end }, track: track.index, by });
      }
  }
  return spans;
}
