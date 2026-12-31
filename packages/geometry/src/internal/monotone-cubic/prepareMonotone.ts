import type { IAutoMovieInterpolateMonotone } from "@automovie/interface";

import type { IMonotoneCubic } from "./IMonotoneCubic";
import { evaluateMonotoneCubic } from "./evaluateMonotoneCubic";
import { evaluateMonotoneCubicSlope } from "./evaluateMonotoneCubicSlope";
import { writeMonotoneSlopes } from "./writeMonotoneSlopes";

/** Prepare a shape-preserving cubic interpolant and its derivative using Fritsch and Carlson (1980). */
export function prepareMonotone(
  props: IAutoMovieInterpolateMonotone.IProps,
): IMonotoneCubic {
  const n: number = props.knots.length;
  if (n === 0)
    throw new Error("monotone interpolation needs at least one knot");
  if (props.values.length !== n)
    throw new Error("monotone interpolation needs one value per knot");
  const xs: number[] = [...props.knots];
  const ys: number[] = [...props.values];
  for (let k: number = 0; k < n; ++k) {
    if (k > 0 && xs[k]! <= xs[k - 1]!)
      throw new Error(`monotone interpolation knot ${k} does not increase`);
  }
  const period: number | undefined = props.period;
  if (period !== undefined) {
    if (xs[0]! < 0 || xs[n - 1]! >= period)
      throw new Error("periodic knots must lie in [0, period)");
  }
  const slopes: Float64Array = new Float64Array(n);
  const width: number = period ?? 0;
  writeMonotoneSlopes(xs, ys, n, width, slopes);
  return {
    value: (x: number): number =>
      evaluateMonotoneCubic(xs, ys, slopes, n, width, x),
    slope: (x: number): number =>
      evaluateMonotoneCubicSlope(xs, ys, slopes, n, width, x),
  };
}
