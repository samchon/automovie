import type { AutoMovieHumanSide } from "../human/AutoMovieHumanSide";

/**
 * Open or close a straight zipper on a fixed pouch.
 *
 * The working hand pinches the pull's two opposed faces, thumb on `thumb` and
 * index on `index`, and draws the slider along its articulation; the other
 * index braces the pouch's casing at `brace` through the stroke.
 */
export interface IAutoMovieMotionHumanZip {
  /** Subject of the fixed pouch prop. */
  pouch: string;

  /** The pull's face taken by the working thumb. */
  thumb: string;

  /** The pull's opposite face taken by that hand's index finger. */
  index: string;

  /** The pouch's stationary casing site the other hand's index braces. */
  brace: string;

  /** The slider's articulation on the pouch. */
  slider: string;

  /** Closing the zipper or opening it; `close` when absent. */
  direction?: "close" | "open";

  /**
   * The slider's travel at the stroke's end, metres along its articulation;
   * its full travel when absent.
   */
  travel?: number;

  /**
   * Positive stroke duration at unit tempo, seconds. Required: no natural value
   * is defined, so the author sets it (provisional: no timing study was read).
   */
  duration: number;

  /** Hand pulling the tab. Defaults to the right. */
  hand?: AutoMovieHumanSide;
}
