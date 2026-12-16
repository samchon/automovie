/** An owned dimensionless number. */
export interface IAutoMovieMotionOperandValue {
  /** Use the supplied number. */
  readonly type: "value";

  /** Number copied when the declaration is compiled. */
  readonly value: number;
}
