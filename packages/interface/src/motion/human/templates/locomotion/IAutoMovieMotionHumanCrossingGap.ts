import type { IAutoMovieMotionHumanCrossing } from "./IAutoMovieMotionHumanCrossing";

/**
 * An airborne crossing from one fixed top surface to another.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCrossingGap {
  /** Discriminant: a gap between two decks. */
  kind: "gap";

  /** The surface both feet bear on at entry. */
  from: IAutoMovieMotionHumanCrossing.ISurface;

  /** The surface to land on. */
  to: IAutoMovieMotionHumanCrossing.ISurface;

  /**
   * Height above take-off in metres. Omission leaves the apex unconstrained.
   *
   * @exclusiveMinimum 0
   */
  apex?: number;
}
