import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { NEAREST } from "../motion-addition/NEAREST";

/**
 * List the seconds inside a piece at which a cubic passes a value, rising.
 *
 * Between two turns a cubic runs one way, so it passes the value there once at most, and halving
 * finds that second to within `NEAREST`. A turn that lies at the value itself is listed too, because
 * the cubic may go on through it.
 *
 * @param offset Where the four numbers of the cubic begin.
 */
export function cubicLevels(
  coefficients: Float64Array,
  seconds: number,
  level: number,
  offset: number = 0,
): number[] {
  const { cubicTurns, cubicValue } = AutoMovieGeometryCubicPieceOperations;
  /** -1 below the value, 0 at it and 1 above it. */
  const side = (second: number): number => Math.sign(
    cubicValue(coefficients, offset, second) - level,
  );
  const places: readonly number[] = [
    0,
    ...cubicTurns(coefficients, offset, 0, seconds),
    seconds,
  ];
  const found: number[] = [];
  for (let index: number = 1; index < places.length; ++index) {
    let from: number = places[index - 1]!;
    let to: number = places[index]!;
    const begins: number = side(from);
    const ends: number = side(to);
    if (ends === 0 && to < seconds) found.push(to);
    if (!(begins * ends < 0)) continue;
    while (to - from > NEAREST) {
      const middle: number = (from + to) / 2;
      if (side(middle) === begins) from = middle;
      else to = middle;
    }
    found.push(to);
  }
  return found;
}
