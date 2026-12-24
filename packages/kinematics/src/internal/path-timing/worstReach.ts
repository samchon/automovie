import type { ITimingCell } from "./ITimingCell";
import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingTrack } from "./ITimingTrack";
import type { PathLimitKind } from "./PathLimitKind";
import { limitShare } from "./limitShare";
import { scaleSeconds } from "./scaleSeconds";
import { timingCells } from "./timingCells";
import { trackLimits } from "./trackLimits";

/**
 * The limit that asks for the most time, with a bound of the share that is reached.
 *
 * Each cell has an upper bound from ranges and lower ones at single seconds. A cell is
 * divided until its bound lies within the closeness of the greatest value found in any of
 * them. So no peak is missed, and the share is too large by one part in ten thousand at
 * most. The limits are compared by the factor of time after which each would be kept.
 *
 * @returns \`null\` when no track moves.
 */
export function worstReach(
  pieces: Pick<ITimingPieces, "times" | "coefficients">,
  tracks: readonly ITimingTrack[],
): ITimingReach | null {
  const cubics: readonly Float64Array[] = pieces.times.slice(1).map(
    (_, piece: number): Float64Array =>
      Float64Array.from(pieces.coefficients.slice(4 * piece, 4 * piece + 4)),
  );
  let worst: ITimingReach | null = null;
  let factor: number = 0;
  const meet = (
    track: ITimingTrack,
    by: PathLimitKind,
    ratio: number,
  ): void => {
    const asked: number = scaleSeconds({ by, ratio });
    if (asked <= factor) return;
    factor = asked;
    worst = { track: track.index, by, ratio };
  };
  const open: {
    readonly track: ITimingTrack;
    readonly by: PathLimitKind;
    readonly cell: ITimingCell;
    readonly from: number;
    readonly to: number;
  }[] = [];
  for (const track of tracks) {
    const cells: readonly ITimingCell[] = timingCells(pieces, track);
    for (const by of trackLimits(track))
      for (const cell of cells) {
        const { from, to }: ITimingCell = cell;
        for (const second of [from, (from + to) / 2, to])
          meet(track, by, limitShare(track, cell, by, cubics[cell.piece], second, second));
        open.push({ track, by, cell, from, to });
      }
  }
  const bounds: { readonly track: ITimingTrack; readonly by: PathLimitKind; readonly ratio: number }[] = [];
  for (const { track, by, cell, from, to } of open) {
    const cubic: Float64Array = cubics[cell.piece];
    const ratio: number = Math.max(
      0,
      limitShare(track, cell, by, cubic, from, to),
    );
    const asked: number = scaleSeconds({ by, ratio });
    if (asked <= factor) continue;
    if (
      asked <= factor * (1 +
      CLOSENESS) ||
      to - from <= SHORTEST_PART * (cell.to -
      cell.from)
    ) {
      bounds.push({ track, by, ratio });
      continue;
    }
    const middle: number = (from + to) / 2;
    for (const second of [(from + middle) / 2, (middle + to) / 2])
      meet(track, by, limitShare(track, cell, by, cubic, second, second));
    open.push(
      { track, by, cell, from, to: middle },
      { track, by, cell, from: middle, to },
    );
  }
  for (const { track, by, ratio } of bounds) meet(track, by, ratio);
  return worst;
}

/** Greatest share by which the factor of time may lie above the true one. */
const CLOSENESS = 3e-5;

/** Shortest part of a cell that is divided, a share of its length. */
const SHORTEST_PART = 1e-12;
