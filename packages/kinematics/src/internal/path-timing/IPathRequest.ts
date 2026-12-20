/** All times are seconds relative to the start of the path. */
export interface IPathRequest {
  /** Omit to take the fastest profile. */
  readonly duration?: number;
  /** Require equality even when adjacent interpolation weights straddle the request. */
  readonly exact?: boolean;
  readonly deadline?: number;
  /** Exact times of named path knots, indexed in path order. */
  readonly pins?: readonly (readonly [number, number])[];
}
