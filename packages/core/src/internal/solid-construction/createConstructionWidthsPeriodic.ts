import { AutoMovieCoreSplineCurve } from "../../geometry/curve/AutoMovieCoreSplineCurve";

/*
 * The periodic cubic B-spline through values at uniform parameters from a
 * start, one turn.
 * Parameter values: The values, mm.
 * Parameter start: The parameter of the first value.
 * Returns: The law.
 */
export function createConstructionWidthsPeriodic(
  values: readonly number[],
  start: number,
): (t: number) => number {
  const n: number = values.length;
  const coefficients: number[] = AutoMovieCoreSplineCurve.interpolate(
    values.map((v: number): [number, number] => [v, 0]),
  );
  return (t: number): number =>
    AutoMovieCoreSplineCurve.evaluate(coefficients, n, t - start)[0];
}
