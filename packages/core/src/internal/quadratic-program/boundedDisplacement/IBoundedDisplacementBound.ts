/** One caller row as a closed interval over its displacement normal. */
export interface IBoundedDisplacementBound {
  indices: number[];
  weights: number[];
  lower: number;
  upper: number;
}
