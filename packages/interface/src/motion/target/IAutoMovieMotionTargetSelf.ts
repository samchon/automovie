import type { AutoMovieHumanoidRegion } from "../../skeleton/AutoMovieHumanoidRegion";

/**
 * A region of the performer's own body, read on the posture the performer is
 * in.
 */
export interface IAutoMovieMotionTargetSelf {
  /** Discriminator. */
  kind: "self";
  /** The region of the performer's own body. */
  region: AutoMovieHumanoidRegion;
}
