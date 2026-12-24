/** A number over a stretch of a ground, as a cubic of the metres. */
export interface ILine {
  /** Metres from the begin of the way to the begin of the stretch. */
  readonly from: number;

  /** Metres to its end. */
  readonly to: number;

  /** Four coefficients over the metres since `from`, from the constant on. */
  readonly coefficients: Float64Array;
}
