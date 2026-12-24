/** Coordinates of one rig that cannot be solved apart. */
export interface IRigTie {
  /** Their numbers among all unknowns, as `numberUnknowns` counts them. */
  readonly unknowns: readonly number[];

  /** Whether all of them have to move when one of them does. */
  readonly moves: boolean;
}
