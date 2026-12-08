/** Scale knots and base values shared by a joint multiplier's trials. */
export interface IPreparedJointScale {
  knots: Float64Array;
  scaleAtKnot: (index: number, factor: number) => number;
}
