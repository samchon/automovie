import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * Steps up the face to a cat hang from the wall's top.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanWallRunRun {
  /** Discriminant: a wall run to a cat hang. */
  kind: "run";

  /** Subject of the fixed wall prop. */
  wall: string;

  /** Id of its `face` surface affordance. */
  face: string;

  /** Id of its top `ledge` affordance. */
  top: string;

  /** The foot that plants on the face first; `right` when absent. */
  foot?: AutoMovieHumanSide;
}
