import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/** A named helper opens the leaf by its handle before the chair passes. */
export interface IAutoMovieMotionHumanSceneHeldDoorway {
  /** Discriminator. */
  type: "held";

  /** The helper's subject. */
  helper: string;

  /** The door leaf's subject. */
  door: string;

  /** The leaf's handle affordance. */
  handle: string;

  /** Seconds the helper's opening takes. */
  duration: number;

  /** The helper's hand; the dominant hand when absent. */
  hand?: AutoMovieHumanSide;
}
