export interface IRigidCarrierHold {
  /** Film time it starts at, in; possibly negative infinity. */
  readonly start: number;
  /** Film time it ends at, out; possibly positive infinity. */
  readonly end: number;
  /**
   * Test whether the film time belongs to this stationary domain, using the
   * carrier producer's clock arithmetic for boundary inclusion.
   */
  contains(t: number): boolean;
}
