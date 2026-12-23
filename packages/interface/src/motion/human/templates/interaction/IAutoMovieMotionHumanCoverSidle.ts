import type { IAutoMovieMotionHumanCover } from "./IAutoMovieMotionHumanCover";

/**
 * Step sideways along a wall's face, the back or chest against it.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCoverSidle {
  /** Discriminant: a wall sidle. */
  kind: "sidle";

  /** Subject of the fixed wall prop. */
  wall: string;

  /** Id of its `face` surface affordance. */
  face: string;

  /**
   * Where to stop along the face from its middle, metres; positive toward its
   * right end as seen facing it.
   */
  along: number;

  /** The side against the wall; `back` when absent. */
  against?: IAutoMovieMotionHumanCover.Against;

  /**
   * The trunk's gap from the face, metres. Uses `cover.offset` (0.05 m) when
   * absent.
   */
  offset?: number;
}
