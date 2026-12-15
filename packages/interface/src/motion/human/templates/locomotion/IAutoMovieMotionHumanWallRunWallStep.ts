import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/** One foot planted on the face, ready for the next move. */
export interface IAutoMovieMotionHumanWallRunWallStep {
  /** Discriminant: a single wall step. */
  kind: "wallStep";

  /** Subject of the fixed wall prop. */
  wall: string;

  /** Id of its `face` surface affordance. */
  face: string;

  /** The foot that plants on the face; `right` when absent. */
  foot?: AutoMovieHumanSide;
}
