import type { ITimingCell } from "./ITimingCell";
import type { ITimingTrack } from "./ITimingTrack";
import type { PathLimitKind } from "./PathLimitKind";
import { limitShareRange } from "./limitShareRange";

/**
 * A share of a limit that is nowhere exceeded between two seconds of one cell.
 *
 * For a stretch without length it is the share at that second itself.
 *
 * @param cubic The parameter over the seconds of the timing's piece.
 */
export function limitShare(
  track: ITimingTrack,
  cell: ITimingCell,
  by: PathLimitKind,
  cubic: Float64Array,
  from: number,
  to: number,
): number {
  return limitShareRange(track, cell, by, cubic, from, to).greatest;
}
