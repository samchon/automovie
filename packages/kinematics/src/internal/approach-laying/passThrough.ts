import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieWorkObserver } from "@automovie/interface";

import type { ICurveTerm } from "./ICurveTerm";
import { solveSizes } from "./solveSizes";

/** The two free values at the ends reach two equations away. Pivoting can add two more diagonals above. */
const BAND: number = 2;
const WIDTH: number = 3 * BAND + 1;

/**
 * Movements between two targets that have stated values at some seconds in between. At both ends they
 * have neither value nor rate nor acceleration, so both targets keep theirs.
 *
 * It is one cubic spline with a knot at each stated second and one more on each side of them. Its
 * unknowns are the rates at all inner knots and the values at those two, and its equations are the
 * equal accelerations at the inner knots and none at the ends. Each touches its neighbours alone.
 *
 * @param seconds In rising order, all between `from` and `to`, one at least.
 * @param values One list of components for each second.
 * @param bends The bends of the movement to which it is added. Where one does not lie between an end
 *   and the second next to it, the middle of both takes its place.
 * @param work Charged each knot in each component before the equations are formed, and the solution of them.
 * @returns One term per component, or none if a bend has no room or the equations leave a rate open.
 */
export function passThrough(
  from: number,
  seconds: readonly number[],
  to: number,
  bends: readonly [number, number],
  values: readonly Float64Array[],
  work?: IAutoMovieWorkObserver,
): readonly ICurveTerm[] {
  const [first, last]: readonly [number, number] = [
    seconds[0]!,
    seconds.at(-1)!,
  ];
  const times = new Float64Array(seconds.length + 4);
  times[0] = from;
  times[1] =
    bends[0] > from && bends[0] < first ? bends[0] : (from + first) / 2;
  times.set(seconds, 2);
  times[times.length -
    2] =
    bends[1] > last && bends[1] < to ? bends[1] : (last + to) / 2;
  times[times.length - 1] = to;
  if (
    times[1]! <= from ||
    times[1]! >= first ||
    times.at(-2)! <= last ||
    times.at(-2)! >= to
  )
    return [];
  const inner: number = times.length - 2;
  const width: number = values[0]!.length;
  work?.debit("operations", times.length * width);
  const spanOf = (piece: number): number => times[piece + 1]! - times[piece]!;
  // The first unknown is the mean rate of the first piece and the last one that of the last piece, turned
  // over, so that all unknowns are rates. Those between them are the rates at the inner knots.
  const rows: number[][] = Array.from({ length: inner + 2 }, () =>
    Array.from({ length: WIDTH }, () => 0),
  );
  const right: Float64Array[] = rows.map(() => new Float64Array(width));
  rows[0]![0] = 6;
  rows[0]![1] = -2;
  rows[inner + 1]![inner % WIDTH] = 2;
  rows[inner + 1]![(inner + 1) % WIDTH] = 6;
  for (let knot: number = 1; knot <= inner; ++knot) {
    const [before, behind]: readonly [number, number] = [
      spanOf(knot - 1),
      spanOf(knot),
    ];
    const [near, far]: readonly [number, number] = [
      behind / (before + behind),
      before / (before + behind),
    ];
    const row: number[] = rows[knot]!;
    row[knot % WIDTH] = 4;
    if (knot > 1) row[(knot - 1) % WIDTH] = 2 * near;
    if (knot < inner) row[(knot + 1) % WIDTH] = 2 * far;
    addValue(knot - 1, (-6 * near) / before);
    addValue(knot, (6 * near) / before - (6 * far) / behind);
    addValue(knot + 1, (6 * far) / behind);

    /** Add a value that stands on the right side with this factor. */
    function addValue(at: number, factor: number): void {
      if (at === 0 || at === inner + 1) return;
      if (at === 1) row[0] = row[0]! - factor * spanOf(0);
      else if (at === inner) {
        const last: number = (inner + 1) % WIDTH;
        row[last] = row[last]! - factor * spanOf(inner);
      } else {
        const rowValues = right[knot]!;
        const given = values[at - 2]!;
        for (let c = 0; c < width; ++c)
          rowValues[c] = rowValues[c]! + factor * given[c]!;
      }
    }
  }
  const solved = solveSizes(rows, right, BAND, work);
  if (typeof solved === "number") return [];

  return Array.from({ length: width }, (_, c): ICurveTerm => {
    const valueAt = (at: number): number => {
      if (at === 0 || at === inner + 1) return 0;
      if (at === 1) return solved[0]![c]! * spanOf(0);
      return at === inner ? solved[inner + 1]![c]! * spanOf(inner) : values[at - 2]![c]!;
    };
    const rateAt = (at: number): number => (at === 0 || at === inner + 1 ? 0 : solved[at]![c]!);
    const coefficients: Float64Array = new Float64Array(4 * (inner + 1));
    for (let piece: number = 0; piece <= inner; ++piece)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients, 4 * piece, spanOf(piece), valueAt(piece), rateAt(piece), valueAt(piece + 1), rateAt(piece + 1),
      );
    return { times, coefficients, sizes: Float64Array.from({ length: width }, (
      _none,
      other,
    ) => (other === c ? 1 : 0)) };
  });
}
