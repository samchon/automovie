/** The one cubic of each component that a curve follows over an interval. */
export interface ICurveStretch {
  /** Four coefficients for each component, in seconds since the begin of the interval. */
  readonly coefficients: Float64Array;

  /** Length of the interval, seconds. */
  readonly seconds: number;
}
