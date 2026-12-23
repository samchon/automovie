import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";
import type { IAutoMovieMotionHumanCrossing } from "./IAutoMovieMotionHumanCrossing";

/**
 * A low obstruction stepped over with planted feet.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanCrossingStep {
  /** Discriminant: a stepped crossing. */
  kind: "step";

  /** Subject of the fixed, shaped obstacle ahead. */
  obstacle: string;

  /** The foot that crosses first; stepOver's choice when absent. */
  lead?: AutoMovieHumanSide;

  /**
   * The level surface beyond the obstacle both feet land on, such as a
   * bathtub's floor inside its rim; the entry floor's height when absent.
   */
  onto?: IAutoMovieMotionHumanCrossing.ISurface;
}
