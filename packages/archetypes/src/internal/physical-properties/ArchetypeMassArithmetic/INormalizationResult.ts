/** The result of `normalization`. */
export interface INormalizationResult {
  /** The largest weight, which every weight is divided by. */
  scale: number;

  /** The sum of each weight divided by `scale`, dimensionless. */
  total: number;
}
