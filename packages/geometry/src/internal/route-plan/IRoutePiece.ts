/** A line, a part of a circle or a turn on the spot, from the pose before it. */
export interface IRoutePiece {
  /** Radians from the body's heading to the way it goes. */
  readonly course: number;
  /** Metres of the origin's way, never negative. */
  readonly length: number;
  /** Radians, positive from `+Z` to `+X`. */
  readonly turn: number;
}
