/** A place at which the direction of a frame on a way jumps. */
export interface ICornerTurn {
  /** The parameter. */
  readonly at: number;

  /** Degrees between both directions. */
  readonly angle: number;
}
