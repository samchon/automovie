import type { IAutoMovieStagedCurve } from "@automovie/interface";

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
  const coefficients: readonly number[] = times.slice(1).flatMap((end, piece) => {
    const h: number = end - times[piece]!;
    return Array.from({ length: width }, (_, axis) => {
      const [a, b, v, w] = [values[piece]![axis]!, values[piece + 1]![axis]!, rates[piece]![axis]!, rates[piece + 1]![axis]!];
      return [a, v, (3 * (b - a) - h * (2 * v + w)) / (h * h), (2 * (a - b) + h * (v + w)) / (h * h * h)];
    }).flat();
  });
  return { kind, width, times: Float64Array.from(times), coefficients: Float64Array.from(coefficients) };
}
