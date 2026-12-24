/**
 * The motion that a fit between two contact frames leaves open: a lid that
 * turns on its rim, a book that slides along a shelf's rail.
 */
export interface IAutoMoviePropRelationFreedom {
  /** Axis of the cited affordance's frame that the motion follows. */
  axis: "x" | "y" | "z";

  /** Whether the prop may stand turned by any angle about the axis. */
  turn?: boolean;

  /**
   * How far along the axis the prop's site may stand from the cited one, in
   * metres; at the cited one when absent.
   */
  slide?: { least: number; most: number };
}
