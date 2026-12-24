/** One decoded influence set, four values for each vertex. */
export interface ISkinInfluences {
  /** Places in the skin's joint list. */
  joints: Float64Array;
  weights: Float64Array;
  /** How far storage may move one weight that is not zero. */
  step: number;
}
