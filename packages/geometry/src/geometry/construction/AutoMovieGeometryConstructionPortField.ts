
import { constantConstructionPortField } from "../../internal/construction-port/constantConstructionPortField";
import { periodicConstructionPortField } from "../../internal/construction-port/periodicConstructionPortField";
import type { IAutoMovieConstructionPortField } from "./IAutoMovieConstructionPortField";

/**
 * A periodic scalar on a port's clock, read with the two derivatives a band's
 * jets need: a port curve's share between its columns, a curved rail's station,
 * the band's cross speed on each side and its correspondence to the part's
 * phase.
 */
export namespace AutoMovieGeometryConstructionPortField {
  /**
   * The periodic cubic spline through values at the clocks `2 pi j / m`: the
   * unique C2 uniform periodic cubic interpolant (the curve
   * `AutoMovieGeometryNaturalSpline.periodic` reads by its knot curvatures), here
   * in its B-spline form, read with two derivatives.
   *
   * @param values The values, `m >= 3`.
   * @returns The field.
   */
  export function periodic(
    values: readonly number[],
  ): IAutoMovieConstructionPortField.IField {
    return periodicConstructionPortField(values);
  }

  /**
   * One constant field.
   *
   * @param value The value.
   * @returns The field: the value, no derivative.
   */
  export function constant(
    value: number,
  ): IAutoMovieConstructionPortField.IField {
    return constantConstructionPortField(value);
  }
}
