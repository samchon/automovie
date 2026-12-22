/** Weights of knot values on an interpolating cubic and on its slope. */
export interface ICubicKnotWeights {
  /** One row of weights per target. */
  readonly value: Float64Array[];
  readonly slope: Float64Array[];
}
