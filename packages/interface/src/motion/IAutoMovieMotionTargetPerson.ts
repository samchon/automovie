import type { AutoMovieHumanoidRegion } from "../skeleton/AutoMovieHumanoidRegion";

/**
 * A region of another subject's body, committed to at the action's commit
 * event and tracked afterwards.
 */
export interface IAutoMovieMotionTargetPerson {
  /** Discriminator. */
  kind: "person";
  /** The other subject's id. */
  subject: string;
  /** The region aimed at. */
  region: AutoMovieHumanoidRegion;
}
