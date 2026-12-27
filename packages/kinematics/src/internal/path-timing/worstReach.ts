import type { ITimingPieces } from "./ITimingPieces";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingTrack } from "./ITimingTrack";
import { limitShare } from "./limitShare";
import { scaleSeconds } from "./scaleSeconds";
import { timingCells } from "./timingCells";
import { trackLimits } from "./trackLimits";

/**
 * The limit that asks for the most time, with the share that is reached.
 *
 * In a cell one cubic of the time meets one of the track. Each limit is read there at even
 * steps, both ends among them, and once more at the top of the parabola through the greatest
 * share and its two neighbours. So the answer is sampled and no bound. On a straight way it is
 * exact, because the speed is a parabola there and its changes are lines. The limits are
 * compared by the factor of time after which each would be kept.
 *
 * @returns `null` when no track moves.
 */
export function worstReach(
  pieces: ITimingPieces,
  tracks: readonly ITimingTrack[],
): ITimingReach | null {
  let worst: ITimingReach | null = null;
  let factor: number = 0;
  for (const track of tracks)
    for (const cell of timingCells(pieces, track)) {
      const { piece, from, to } = cell;
      const cubic: Float64Array = Float64Array.from(
        pieces.coefficients.slice(4 * piece, 4 * piece + 4),
      );
      const step: number = (to - from) / STEPS;
      for (const by of trackLimits(track)) {
        const read = (at: number): number =>
          limitShare(
            track,
            cell,
            by,
            cubic,
            at === STEPS ? to : from + at * step,
          );
        const shares: readonly number[] = Array.from(
          { length: STEPS + 1 },
          (_, at: number): number => read(at),
        );
        const most: number = Math.max(...shares);
        const at: number = shares.indexOf(most);
        let ratio: number = most;
        if (at > 0 && at < STEPS) {
          const [before, after]: readonly number[] = [
            shares[at - 1],
            shares[at + 1],
          ];
          const bend: number = before - 2 * most + after;
          if (bend < 0)
            ratio = Math.max(most, read(at + (before - after) / (2 * bend)));
        }
        const asked: number = scaleSeconds({ by, ratio: Math.max(0, ratio) });
        if (asked <= factor) continue;
        factor = asked;
        worst = { track: track.index, by, ratio };
      }
    }
  return worst;
}

/** Even steps at which each cell is read. */
const STEPS = 8;
