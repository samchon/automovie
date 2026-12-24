/** Where a track is furthest past a target. */
export interface IFurthest {
  /** Number of the target, -1 for the begin. */
  readonly target: number;

  /** The second at which it is there. */
  readonly second: number;

  /** How far past it, in the unit of the track. */
  readonly amount: number;
}
