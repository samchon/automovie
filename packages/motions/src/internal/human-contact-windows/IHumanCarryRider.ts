import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

/**
 * A hold as an action carries it.
 */
export interface IHumanCarryRider {
  /** The hold. */
  held: IAutoMovieMotionHumanSegment.IHeld;

  /** The bit for its hand. */
  side: number;

  /** The hand it blocks for later holds, if it rides a carrier. */
  blocks: number;

  /** The film second it starts. */
  start: number;

  /** The film second its carry is captured at. */
  captured: number;

  /** Whether it rides at the second it is captured at. */
  opens: boolean;

  /** The film second it stops riding. */
  end: number;
}
