import type { IAutoMovieInterpolateSpline } from "@automovie/interface";

import { fitSweepSpline } from "./fitSweepSpline";

/** Build a C2 spline under tension with a sampled overshoot policy. */
export function interpolateSpline(
  props: IAutoMovieInterpolateSpline.IProps,
): (x: number) => number {
  const n: number = props.knots.length;
  if (n === 0) throw new Error("spline interpolation needs at least one knot");
  if (props.values.length !== n)
    throw new Error("spline interpolation needs one value per knot");
  const xs: Float64Array = Float64Array.from(props.knots);
  const ys: Float64Array = Float64Array.from(props.values);
  for (let k: number = 0; k < n; ++k) {
    if (k > 0 && xs[k]! <= xs[k - 1]!)
      throw new Error(`spline interpolation knot ${k} does not increase`);
  }
  const period: number = props.period ?? 0;
  if (props.period !== undefined && (xs[0]! < 0 || xs[n - 1]! >= period))
    throw new Error("periodic knots must lie in [0, period)");
  return fitSweepSpline(xs, ys, period);
}
