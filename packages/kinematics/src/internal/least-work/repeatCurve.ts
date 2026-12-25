import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";

/** Two numbers are one when they differ by less than this share of the greatest size beside them. */
const CLOSENESS: number = AutoMovieGeometryMath.pow(2, -40);

/**
 * Keep one pass of a curve that is made of equal passes, with their count and what each
 * component gains from one to the next.
 *
 * The passes have to fill the curve from its first knot to its last one, because a curve
 * repeats as a whole or not at all. The shortest pass is taken. An attitude has to come back
 * to the same four numbers. Every piece is compared with that of the first pass, so no
 * error adds up.
 */
export function repeatCurve(
  curve: IAutoMovieStagedCurve,
): IAutoMovieStagedCurve {
  const { kind, width, times, coefficients, repeats } = curve;
  const pieces: number = times.length - 1;
  if (repeats !== undefined) return curve;
  for (let length: number = 1; 2 * length <= pieces; ++length) {
    if (pieces % length !== 0) continue;
    const rise: Float64Array = Float64Array.from({ length: width }, (
      _: unknown,
      c: number,
    ): number =>
      coefficients[4 * (width * length + c)]! - coefficients[4 * c]!);
    if (kind === "attitude") {
      if (rise.some((one: number): boolean => Math.abs(one) > CLOSENESS))
        continue;
      rise.fill(0);
    }
    if (comesAgain(curve, length, rise))
      return {
        kind, width, times: times.slice(0, length + 1), coefficients: coefficients.slice(0, 4 * width * length),
        repeats: { count: pieces / length, rise },
      };
  }
  return curve;
}

/** Tell whether every piece is that of the first pass, later and higher by the whole passes before it. */
function comesAgain(
  { width, times, coefficients }: IAutoMovieStagedCurve,
  length: number,
  rise: Float64Array,
): boolean {
  const period: number = times[length]! - times[0]!;
  for (let piece: number = length; piece < times.length - 1; ++piece) {
    const first: number = piece % length;
    const pass: number = (piece - first) / length;
    const seconds: number = times[first + 1]! - times[first]!;
    const end: number = times[piece + 1]!;
    if (
      Math.abs(times[first + 1]! + pass * period - end) >
      CLOSENESS * Math.max(Math.abs(end), period)
    )
      return false;
    let size: number = 0;
    let apart: number = 0;
    for (let c: number = 0; c < width; ++c) {
      let unit: number = 1;
      for (let power: number = 0; power < 4; ++power, unit *= seconds) {
        const own: number = coefficients[4 * (width * piece + c) + power]!;
        const before: number = coefficients[4 * (width * first +
          c) +
          power]! +
          (power === 0 ? pass * rise[c]! : 0);
        size = Math.max(size, Math.abs(own * unit));
        apart = Math.max(apart, Math.abs((own - before) * unit));
      }
    }
    if (apart > CLOSENESS * size) return false;
  }
  return true;
}
