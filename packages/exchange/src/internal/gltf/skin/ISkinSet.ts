/** Four influences of every vertex, from one `JOINTS_n` and `WEIGHTS_n` pair. */
export interface ISkinSet {
  /** Accessor of the joint places. */
  joints: number;
  /** Accessor of the weights. */
  weights: number;
  /** How far storage may move one weight that is not zero. */
  step: number;
}
