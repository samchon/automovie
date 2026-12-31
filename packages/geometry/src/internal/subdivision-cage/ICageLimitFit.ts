/** Controls whose limit positions approach given targets, with their measured error. */
export interface ICageLimitFit {
  readonly control: Float64Array;
  /** Largest distance from a target before fitting. */
  readonly initialError: number;
  /** Largest distance from a target, measured on the returned controls. */
  readonly error: number;
  readonly iterations: number;
  readonly failedReason: string | null;
  /** Limit positions computed. */
  readonly evaluations: number;
}
