import { AutoMovieGeometryDenseLinearAlgebraOperations } from "@automovie/geometry";

import type { ICurveTerm } from "./ICurveTerm";

/**
 * A movement out and back between two targets that is 1 at a second in between. At both
 * ends it has neither value nor rate nor acceleration, so both targets keep theirs.
 *
 * Four cubics have four third derivatives, and these are the four conditions.
 *
 * @param bends The bends of the movement to which it is added. Where they do not lie on
 *   both sides of the second, the middle of that side takes their place.
 */
export function placeHalf(
  from: number,
  middle: number,
  to: number,
  bends: readonly [number, number],
  sizes: Float64Array,
): ICurveTerm {
  const times: Float64Array = Float64Array.of(
    from,
    bends[0] > from && bends[0] < middle ? bends[0] : (from + middle) / 2,
    middle,
    bends[1] > middle && bends[1] < to ? bends[1] : (middle + to) / 2,
    to,
  );
  const length: number = to - from;
  const [end, at] = [1, (middle - from) / length];
  // What a third derivative of 1 on one piece gives later on, in shares of the length.
  const effect = (piece: number, second: number, order: 0 | 1 | 2): number => {
    const [begin, stop] = [(times[piece]! - from) / length, Math.min(second, (times[piece + 1]! - from) / length)];
    const [near, far] = [second - stop, second - begin];
    return stop <= begin ? 0 : order === 2 ? far - near : order === 1 ? (far * far - near * near) / 2 : (far * far * far - near * near * near) / 6;
  };
  const pieces: readonly number[] = [0, 1, 2, 3];
  const thirds: readonly number[] = AutoMovieGeometryDenseLinearAlgebraOperations.solveDenseSystem(
    [
      pieces.map((piece) => effect(piece, end, 2)),
      pieces.map((piece) => effect(piece, end, 1)),
      pieces.map((piece) => effect(piece, end, 0)),
      pieces.map((piece) => effect(piece, at, 0)),
    ],
    [0, 0, 0, 1],
  )!;
  const coefficients: Float64Array = new Float64Array(16);
  for (const piece of pieces) {
    const begin: number = (times[piece]! - from) / length;
    const sum = (order: 0 | 1 | 2): number => pieces.reduce((all, one) => all + thirds[one]! * effect(one, begin, order), 0);
    coefficients.set(
      [sum(0), sum(1) / length, sum(2) / 2 / (length * length), thirds[piece]! / 6 / (length * length * length)],
      4 * piece,
    );
  }
  return { times, coefficients, sizes };
}
