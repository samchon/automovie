/** A vector over one piece of time, in level axes, each part from the lowest order up. */
export interface ILevelPolynomials {
  readonly x: readonly number[];
  readonly y: readonly number[];
  readonly z: readonly number[];
}
