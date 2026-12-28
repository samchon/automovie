import type { ILengthTable } from "./ILengthTable";
import type { ITimingTrack } from "./ITimingTrack";
import { ROOT_CLOSENESS } from "./ROOT_CLOSENESS";
import { trackPiece } from "./trackPiece";
import { wayLength } from "./wayLength";

/**
 * The length of a way from one parameter to another, summed in parts of its pieces.
 *
 * A part is halved until its two halves give the same length as the part itself, but for a
 * difference that no picture shows. The
 * halves are then the parts of the table, because a place within a part is found by the
 * same sum. So the length has no jump between two parts, which would look like an
 * acceleration.
 *
 * Each run builds its own table from the current track and parameter interval.
 * For m pieces and n accepted subdivisions, the stack uses at most one pending
 * half per depth. There are 4n - m quadratures and 6n + 2 stored numbers.
 * No table survives the run. Inversion clamps outside the length range, then
 * searches the cumulative lengths and integrates only within the chosen half.
 * At the depth limit both halves are retained. The resulting timing still
 * has to pass the speed and acceleration checks in lengthPieces.
 */
export function lengthTable(
  track: ITimingTrack,
  from: number,
  to: number,
  lengthTolerance?: number,
): ILengthTable {
  const { knots }: ITimingTrack = track;
  const places: number[] = [from];
  const lengths: number[] = [0];
  const pieces: number[] = [];
  for (
    let piece: number = trackPiece(knots, from);
    piece < knots.length - 1 && knots[piece]! < to;
    ++piece
  ) {
    const start: number = Math.max(from, knots[piece]!);
    const stop: number = Math.min(to, knots[piece + 1]!);
    const length: number = wayLength(track, piece, start, stop);
    if (!track.along) {
      lengths.push(lengths[lengths.length - 1]! + length);
      places.push(stop);
      pieces.push(piece);
      continue;
    }
    const near: number =
      lengthTolerance !== undefined && lengthTolerance > 0
        ? lengthTolerance
        : ROOT_CLOSENESS * length;
    const open: (readonly [begin: number, end: number, depth: number, total: number])[] = [
      [start, stop, 0, length],
    ];
    for (let next = open.pop(); next !== undefined; next = open.pop()) {
      const [begin, end, depth, total] = next;
      const middle: number = (begin + end) / 2;
      const first: number = wayLength(track, piece, begin, middle);
      const second: number = wayLength(track, piece, middle, end);
      if (
        depth < HALVINGS &&
        Math.abs(first + second - total) > near
      ) {
        open.push(
          [middle, end, depth + 1, second],
          [begin, middle, depth + 1, first],
        );
        continue;
      }
      const sum: number = lengths[lengths.length - 1]!;
      lengths.push(sum + first, sum + first + second);
      places.push(middle, end);
      pieces.push(piece, piece);
    }
  }
  return { places, lengths, pieces };
}

/** Greatest number of times a piece is halved. */
const HALVINGS = 20;
