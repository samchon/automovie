/** A correction that leaves the way between nothing and its first or last pose for a moment. */
export interface ISwing {
  /** Number of the body. */
  readonly body: number;

  /** Number of the coordinate, or which part of the root it is. */
  readonly freedom: number | "place" | "attitude";

  /** By how much at the most, in the unit of the curve. */
  readonly amount: number;

  /** The second at which it is furthest. */
  readonly second: number;

  /** The second of the pose whose rate leads it there. */
  readonly knot: number;
}
