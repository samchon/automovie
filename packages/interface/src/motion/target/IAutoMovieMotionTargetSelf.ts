import type { AutoMovieHumanoidRegion } from "../../skeleton/AutoMovieHumanoidRegion";

/**
 * A region of the performer's own body, read on the posture the performer is
 * in.
 *
 * @todo Waits for the engine to derive a contact from two shapes and their
 *   materials. Then the contact's shape and its free directions replace this
 *   type.
 */
export interface IAutoMovieMotionTargetSelf {
  /** Discriminator. */
  kind: "self";
  /** The region of the performer's own body. */
  region: AutoMovieHumanoidRegion;
}
