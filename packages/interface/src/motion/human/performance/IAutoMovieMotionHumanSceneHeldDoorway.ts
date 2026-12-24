import type { AutoMovieHumanSide } from "../../../human/anatomy/AutoMovieHumanSide";

/**
 * A named helper opens the leaf by its handle before the chair passes.
 *
 * @todo Waits for the engine's schedule of instants with order and distance
 *   constraints and a law of time between them. Then that schedule, and a
 *   seeded distribution of any parameter, replace this type.
 */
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
