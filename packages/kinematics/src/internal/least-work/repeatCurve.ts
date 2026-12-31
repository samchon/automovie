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
    if (comesAgain(curve, length, rise)) {
      const count = pieces / length;
      // Readers translate the last right limit by the rise of all preceding passes.
      // Leave the curve unfolded if that translation cannot reproduce the exact value.
      const terminal = curve.terminal?.map((value, axis) => value - (count - 1) * rise[axis]!);
      if (terminal?.some((value, axis) =>
        !Object.is(value + (count - 1) * rise[axis]!, curve.terminal![axis])))
        continue;
      return {
        kind, width, times: times.slice(0, length + 1), coefficients: coefficients.slice(0, 4 * width * length),
        repeats: { count, rise },
        ...(terminal && { terminal }),
      };
    }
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
    // Moving the seam changes which rate a reader sees from each side.
    if (times[first + 1]! + pass * period !== times[piece + 1]!) return false;
    for (let c: number = 0; c < width; ++c) {
      const at = 4 * (width * piece + c);
      const initial = 4 * (width * first + c);
      // A large origin cannot conceal a speed, even on its own axis.
      for (let power = 0; power < 4; ++power) {
        const own = coefficients[at + power]!;
        const before = coefficients[initial +
          power]! +
          (power === 0 ? pass * rise[c]! : 0);
        if (!(Math.abs(own - before) <=
          CLOSENESS * Math.abs(own)))
          return false;
      }
    }
  }
  return true;
}
