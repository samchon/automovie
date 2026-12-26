import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import { NEAREST } from "../motion-addition/NEAREST";

/**
 * List the seconds inside a piece at which a cubic passes a value, rising.
 *
 * Between two turns a cubic runs one way, so it passes the value there once at most, and halving
 * finds that second to within `NEAREST`. Interpolate the last bracket so a steep crossing
 * does not leave a false excess at the cut. A turn at the value itself is listed too.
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
  const gap = (second: number): number =>
    cubicValue(coefficients, offset, second) - level;
  const places: readonly number[] = [
    0,
    ...cubicTurns(coefficients, offset, 0, seconds),
    seconds,
  ];
  const found: number[] = [];
  for (let index: number = 1; index < places.length; ++index) {
    let from: number = places[index - 1]!;
    let to: number = places[index]!;
    let left: number = gap(from);
    let right: number = gap(to);
    if (right === 0 && to < seconds) found.push(to);
    if (Math.sign(left) * Math.sign(right) >= 0) continue;
    while (to - from > NEAREST) {
      const middle: number = (from + to) / 2;
      if (middle === from || middle === to) break;
      const value: number = gap(middle);
      if (Math.sign(value) === Math.sign(left)) {
        from = middle;
        left = value;
      } else {
        to = middle;
        right = value;
        if (value === 0) break;
      }
    }
    found.push(from + (to - from) * (left / (left - right)));
  }
  return found;
}
