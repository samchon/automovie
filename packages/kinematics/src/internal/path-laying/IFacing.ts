/** The attitude that follows from the direction of a way at one place. */
export interface IFacing {
  /** Quaternion x, y, z, w. */
  readonly turn: readonly number[];

  /** Its rate over the parameter, or `null` where the way rests. */
  readonly rate: readonly number[] | null;
}
