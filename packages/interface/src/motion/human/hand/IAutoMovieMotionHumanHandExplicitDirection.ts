import type { IAutoMovieMotionHumanHand } from "./IAutoMovieMotionHumanHand";

/**
 * A direction given by explicit components, with their source.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandExplicitDirection {
  /** Discriminant of the explicit components. */
  type: "explicit";
  /** The components. */
  explicit: IAutoMovieMotionHumanHand.IExplicitComponents;
  /** A citation, or `provisional: <capture case name>`. */
  source: string;

  /** Never present: explicit components name no single axis. */
  axis?: never;

  /** Never present: explicit components blend no axes. */
  between?: never;

  /** Never present: explicit components have no blend share. */
  share?: never;
}
