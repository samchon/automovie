/** The nearest point of a cone to a target. */
export interface IConeProjection {
  /** From that point to the target. It is 0 inside, and points out of the cone elsewhere. */
  readonly away: readonly number[];

  /** Factors of the directions whose sum is that point, each 0 or more. */
  readonly parts: readonly number[];
}
