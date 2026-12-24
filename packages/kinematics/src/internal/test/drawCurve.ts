import type { IAutoMovieStagedCurve } from "@automovie/interface";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

/**
 * A curve through drawn values with drawn rates at each time, continuous in both.
 *
 * Its quaternions have length 1 at each time and a rate across them, and neighbours lie
 * less than half a turn apart.
 *
 * @param draw Numbers from 0 to 1.
 */
export function drawCurve(draw: () => number, kind: IAutoMovieStagedCurve["kind"], times: readonly number[]): IAutoMovieStagedCurve {
  const width: 1 | 3 | 4 = kind === "scalar" ? 1 : kind === "place" ? 3 : 4;
  const size: number = kind === "scalar" ? 60 : 1;
  const list = (): number[] => Array.from({ length: width }, () => size * (draw() - 0.5));
  const values: number[][] = [];
  const rates: number[][] = [];
  for (const [index] of times.entries()) {
    const [value, rate] = [list(), list()];
    if (kind === "attitude") {
      const before: readonly number[] | undefined = values[index - 1];
      const raw: readonly number[] = before ? before.map((one, axis) => one + 0.5 * value[axis]!) : value;
      const length: number = Math.sqrt(raw.reduce((sum, one) => sum + one * one, 0));
      raw.forEach((one, axis) => {
        value[axis] = one / length;
      });
      const along: number = rate.reduce((sum, one, axis) => sum + one * value[axis]!, 0);
      rates.push(rate.map((one, axis) => one - along * value[axis]!));
    } else rates.push(rate);
    values.push(value);
  }
  const coefficients: Float64Array = new Float64Array(4 * width * (times.length - 1));
  for (const [piece, end] of times.slice(1).entries())
    for (let axis: number = 0; axis < width; ++axis)
      AutoMovieGeometryCubicPieceOperations.writeCubicPiece(
        coefficients,
        4 * (width * piece + axis),
        end - times[piece]!,
        values[piece]![axis]!,
        rates[piece]![axis]!,
        values[piece + 1]![axis]!,
        rates[piece + 1]![axis]!,
      );
  return { kind, width, times: Float64Array.from(times), coefficients };
}
