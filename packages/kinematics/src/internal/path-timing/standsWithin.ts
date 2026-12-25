import type { ITimingTrack } from "./ITimingTrack";
import { trackRanges } from "./trackRanges";

/**
 * Whether a place may stand still between two parameters of a piece.
 *
 * A stretch is halved until its slope is above 0 everywhere, or until it is too short to
 * tell.
 *
 * @param depth How often the stretch was halved, 0 from outside.
 */
export function standsWithin(
  track: ITimingTrack,
  piece: number,
  from: number,
  to: number,
  depth: number,
): boolean {
  if (trackRanges(track, piece, from, to).first.least > 0) return false;
  if (depth === HALVINGS) return true;
  const middle: number = (from + to) / 2;
  return standsWithin(track, piece, from, middle, depth + 1) ||
    standsWithin(track, piece, middle, to, depth + 1);
}

/** Greatest number of times a stretch is halved. */
const HALVINGS = 30;
