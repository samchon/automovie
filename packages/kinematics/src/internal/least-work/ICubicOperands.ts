/** The played operands before differentiation or subtraction rounds them. */
export interface ICubicOperands {
  readonly curve: Float64Array;
  readonly bound?: Float64Array;
  readonly order?: 0 | 1 | 2;
}
