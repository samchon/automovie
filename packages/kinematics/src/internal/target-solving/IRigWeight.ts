/** What a departure costs on one rig, whatever is asked of it. */
export interface IRigWeight {
  /** The cost of a turn of the root, for each radian. */
  readonly turn: number;

  /** The cost of a shift of the root, for each metre. */
  readonly shift: number;

  /** The cost of each coordinate, as its part of a shared turn. */
  readonly coordinates: Float64Array;
}
