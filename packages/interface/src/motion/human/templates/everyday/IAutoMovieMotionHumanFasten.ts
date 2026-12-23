import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionFrameTargetSite } from "../../../frame/IAutoMovieMotionFrameTargetSite";
import type { IAutoMovieMotionHumanHand } from "../../hand/IAutoMovieMotionHumanHand";

/**
 * Work a garment's or a pouch's fastener with one hand's pinch: draw a zip by
 * its pull, or pass a button through its opening.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanFasten {
  /** What is fastened: a zip's pull and slider, or a button and its opening. */
  fastener: IAutoMovieMotionHumanHand.IFastener;

  /** Closing it or opening it; `close` when absent. */
  direction?: "close" | "open";

  /** The site the other hand holds the cloth or the casing by; none when absent. */
  steady?: IAutoMovieMotionFrameTargetSite;

  /**
   * Positive stroke duration at unit tempo, seconds. Required: no natural value
   * is defined, so the author sets it (provisional: no timing study was read).
   *
   * @exclusiveMinimum 0
   */
  duration: number;

  /** The pinching hand; the dominant hand when absent. */
  hand?: AutoMovieHumanSide;
}
