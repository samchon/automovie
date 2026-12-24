import type { IAutoMovieMotionInterval } from "@automovie/interface";

/** What a frame lacks in height just outside a relation that asks for a clearance there. */
export interface IEdgeLift {
  /** Number of the relation. */
  readonly statement: number;

  /** Which of its edges asks. */
  readonly edge: "begin" | "end";

  /** Which of its two frames moves away: 0 for `a`, 1 for `b`. */
  readonly moving: 0 | 1;

  /** From the contact to the next second that decides the frame, or the reverse. */
  readonly interval: IAutoMovieMotionInterval;

  /** The second at which the whole height is wanted, inside of the interval. */
  readonly second: number;

  /** Metres that are missing there along the normal of `a`. */
  readonly height: number;

  /** Whether nothing decides the frame behind this contact, so that it stays lifted to its end. */
  readonly lasts: boolean;
}
