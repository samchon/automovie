import type { IAutoMovieConstructionChartPoint } from "../chart/IAutoMovieConstructionChartPoint";

/**
 * Closed host-chart loop with an authored centre and positive ellipse
 * semi-axes. Clock zero starts along the positive station direction. Optional
 * column shares scale its radius along each ellipse ray through a periodic
 * cubic. The host trim and exact band use this same continuous curve.
 */
export interface IAutoMovieConstructionPortLoop {
  /** Ellipse centre in host chart station metres and phase radians. */
  centre: IAutoMovieConstructionChartPoint;

  /**
   * Positive base ellipse semi-axes. Station is in metres and phase is in
   * radians less than π.
   */
  semi: IAutoMovieConstructionPortLoop.ISemi;

  /**
   * Sign of the phase component at port clock π/2. Use +1 to follow positive
   * host phase and −1 for negative.
   */
  sense: 1 | -1;

  /**
   * Optional positive radial shares at uniform port clocks. Under the default
   * `shapeSampling: "columns"`, supply one share per column (`2πk / count`);
   * under `shapeSampling: "source"`, supply at least three shares at uniform
   * clocks `2πj / shape.length` defining the original periodic cubic curve.
   * Omission uses the base ellipse.
   */
  shape?: number[];

  /**
   * How `shape` is sampled against a node's column `count`. `"columns"`, the
   * default when omitted, requires `shape.length === count` and rejects any
   * mismatch. `"source"` keeps the authored periodic cubic (`shape.length >= 3`)
   * as the continuous curve, reading exact source knots whenever
   * `(k * shape.length) % count === 0` and evaluating the periodic cubic at
   * intervening column clocks.
   */
  shapeSampling?: "columns" | "source";

  /**
   * Optional station offsets in metres of the loop's centre line, at uniform
   * shares from -1 to +1 of the phase semi-axis about the centre, the share
   * `(phase - centre.phase) / (sense * semi.phaseRadians)`. The natural cubic
   * spline through them, continued past both ends as its straight end
   * tangents, moves every point of the loop along station by its value at the
   * point's phase: the loop is the ellipse of `semi` and `shape` in the chart
   * sheared along station, and follows a bent centre line, as the lips'
   * contact line falls to the commissures. At least two values. Only a port
   * admits a bent loop; omission keeps the centre line straight.
   *
   * @minItems 2
   */
  bend?: number[];
}

/** Named shapes of `IAutoMovieConstructionPortLoop`. */
export namespace IAutoMovieConstructionPortLoop {
  /** The `semi` of `IAutoMovieConstructionPortLoop`. */
  export interface ISemi {
    /** Semi-axis along station, metres. */
    stationMetres: number;
    /**
     * Semi-axis along phase, radians; strictly between 0 and pi.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 3.141592653589793
     */
    phaseRadians: number;
  }
}
