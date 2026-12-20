import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLegAxis,
} from "@automovie/interface";

/**
 * A table's value at s by cubic Hermite, with derivatives from `rate`.
 *
 * @param table Values at whole millimetres from `first`.
 * @param rate Derivative at a station.
 * @param first Station of the table's first value.
 * @param s Station read.
 */
export function humanLegAxisInterpolated(
  table: readonly AutoMovieVector3Tuple[],
  rate: IAutoMovieHumanLegAxis.InterpolatedRate,
  first: number,
  s: number,
): AutoMovieVector3Tuple {
  const i: number = Math.max(
    0,
    Math.min(table.length - 2, Math.floor(s - first)),
  );
  const f: number = s - first - i;
  const a: AutoMovieVector3Tuple = table[i]!;
  const b: AutoMovieVector3Tuple = table[i + 1]!;
  const ma: AutoMovieVector3Tuple = rate(first + i);
  const mb: AutoMovieVector3Tuple = rate(first + i + 1);
  return [0, 1, 2].map(
    (c: number): number =>
      (2 * AutoMovieGeometryMath.pow(f, 3) - 3 * f ** 2 + 1) * a[c]! +
      (AutoMovieGeometryMath.pow(f, 3) - 2 * f ** 2 + f) * ma[c]! +
      (3 * f ** 2 - 2 * AutoMovieGeometryMath.pow(f, 3)) * b[c]! +
      (AutoMovieGeometryMath.pow(f, 3) - f ** 2) * mb[c]!,
  ) as AutoMovieVector3Tuple;
}
