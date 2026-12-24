/** A pose of a cloth on the film clock. */
export interface IMaterialKey {
  readonly time: number;
  /** Its last completed step. */
  readonly step: number;
  /** World coordinates of its particles, packed xyz. */
  readonly positions: ArrayLike<number>;
}
