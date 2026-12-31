import { preparePchipSplinePowers } from "../../internal/curve-interpolation/preparePchipSplinePowers";
import { readPchipSplineAt } from "../../internal/curve-interpolation/readPchipSplineAt";
import { resolvePchipFieldSlopes } from "../../internal/curve-interpolation/resolvePchipFieldSlopes";
import { resolvePchipSlopes } from "../../internal/curve-interpolation/resolvePchipSlopes";
import { resolvePchipStationSlopes } from "../../internal/curve-interpolation/resolvePchipStationSlopes";

/**
 * A scalar piecewise cubic with Fritsch–Butland slope seeds, in arbitrary
 * consistent coordinate and value units. Explicit derivatives replace those
 * seeds. Evaluation rejects extrapolation and chooses the right interval at
 * interior knots.
 */
export class AutoMovieGeometryPchip64 {
  /**
   * Resolve powers from finite values and derivatives per coordinate unit.
   * Coordinates are snapshotted for the scalar evaluator's lifetime.
   */
  public constructor(
    xs: readonly number[],
    values: readonly number[],
    derivatives?: readonly number[],
  ) {
    this.xs = Object.freeze(Array.from(xs));
    this.coefficients = preparePchipSplinePowers(this.xs, values, derivatives);
  }

  /**
   * Evaluate inside the closed coordinate range. Derivative output has value
   * units per coordinate unit. Coordinates outside the range throw.
   */
  public at(x: number, derivative: boolean = false): number {
    return readPchipSplineAt(this.xs, this.coefficients, x, derivative);
  }

  /**
   * Resolve dy/dx at finite, strictly increasing matching stations. Two points
   * use their common secant. Zero or opposite-sign adjacent secants give a zero
   * interior derivative.
   */
  public static slopes(
    xs: readonly number[],
    values: readonly number[],
  ): number[] {
    return resolvePchipStationSlopes(xs, values);
  }

  /**
   * Resolve slopes from corresponding positive finite interval widths and
   * finite secants. The result has one more entry than the interval arrays.
   */
  public static fromSecants(
    h: readonly number[],
    m: readonly number[],
  ): number[] {
    return resolvePchipSlopes(h, m);
  }

  /**
   * Apply scalar slope resolution to corresponding three-component nodes in
   * each station row. Station coordinates and every component must be finite.
   */
  public static fieldSlopes(
    xs: readonly number[],
    rows: readonly (readonly (readonly number[])[])[],
  ): [number, number, number][][] {
    return resolvePchipFieldSlopes(xs, rows);
  }

  /*
   * Powers relative to each interval start.
   */
  private readonly coefficients: readonly (readonly [
    number,
    number,
    number,
    number,
  ])[];

  /*
   * Owned coordinate snapshot used by admission and evaluation.
   */
  private readonly xs: readonly number[];
}
