/*
 * Quantities fixed by one accepted iterate, independent of damping retries.
 */
export interface ILinearization {
  /**
   * Existing primary reach tolerance, metres, at this exact x/Jacobian.
   */
  met: number;

  /** Smallest useful correction for this linearization, in variable units. */
  convergenceStep: number;

  /**
   * Whether the primary is served under that unchanged tolerance.
   */
  served: boolean;

  primarySquared: number;
  secondarySquared: number;

  /**
   * Active-set complement, in the original variable order.
   */
  free: number[];

  /** Coordinate indices of the reduced secondary system. */
  local: number[];

  /**
   * Each variable's place in the complement, -1 outside it.
   */
  places: number[];

  /**
   * Primary normal matrix before adding the changing damping.
   */
  gram: number[][];

  /**
   * Negative primary gradient restricted to those free variables.
   */
  right: number[];

  /**
   * Secondary Jacobian restricted to the same free variables.
   */
  secondary: number[][];
}
