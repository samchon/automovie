import type { ILengthTable } from "./ILengthTable";
import type { ITimingTrack } from "./ITimingTrack";
import { trackPiece } from "./trackPiece";
import { wayLength } from "./wayLength";

/**
 * The length of a way from one parameter to another, summed in parts of its pieces.
 *
 * A part is halved until its two halves give the same length as the part itself. The
 * halves are then the parts of the table, because a place within a part is found by the
 * same sum. So the length has no jump between two parts, which would look like an
 * acceleration.
 */
export function lengthTable(
  track: ITimingTrack,
  from: number,
  to: number,
): ILengthTable {
  const { knots }: ITimingTrack = track;
  const places: number[] = [from];
  const lengths: number[] = [0];
  const pieces: number[] = [];
  for (
    let piece: number = trackPiece(knots, from);
    piece < knots.length - 1 && knots[piece] < to;
    ++piece
  ) {
    const whole: readonly [number, number] = [
      Math.max(from, knots[piece]),
      Math.min(to, knots[piece + 1]),
    ];
    const near: number = SUM_CLOSENESS *
      wayLength(track, piece, whole[0], whole[1]);
    const open: (readonly [begin: number, end: number, depth: number])[] = [
      [...whole, 0],
    ];
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      const [begin, end, depth]: readonly [number, number, number] = next;
      const middle: number = (begin + end) / 2;
      const first: number = wayLength(track, piece, begin, middle);
      const second: number = wayLength(track, piece, middle, end);
      if (
        depth < HALVINGS &&
        Math.abs(first + second - wayLength(track, piece, begin, end)) > near
      ) {
        open.push([middle, end, depth + 1], [begin, middle, depth + 1]);
        continue;
      }
      const sum: number = lengths[lengths.length - 1];
      lengths.push(sum + first, sum + first + second);
      places.push(middle, end);
      pieces.push(piece, piece);
    }
  }
  return { places, lengths, pieces };
}

/** Greatest difference of a part from its two halves, a share of the piece's length. */
const SUM_CLOSENESS = 1e-13;

/** Greatest number of times a piece is halved. */
const HALVINGS = 40;
