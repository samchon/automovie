import { evaluateTensionSpline } from "../tension-spline/evaluateTensionSpline";
import { fitTensionSpline } from "../tension-spline/fitTensionSpline";

/** Fit a periodic spline through knot values. */
export function fitSweepSpline(
  knots: Float64Array,
  values: Float64Array,
  period: number,
): (x: number) => number {
  const count: number = knots.length;
  const derivatives: Float64Array = new Float64Array(count);
  const tension: number = fitTensionSpline(
    knots,
    values,
    count,
    period,
    derivatives,
    new Float64Array(7 * count + 17),
  );
  return (x: number): number =>
    evaluateTensionSpline(
      knots,
      values,
      derivatives,
      count,
      period,
      tension,
      x,
    );
}
