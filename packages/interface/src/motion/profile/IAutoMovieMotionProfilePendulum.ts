import type { IAutoMovieMotionProfile } from "./IAutoMovieMotionProfile";

/**
 * A body hung on a revolute joint, released at rest and left to swing as a
 * rigid pendulum under standard gravity, `I θ'' = -m g A sin θ`, with `θ` the
 * turn from `pendulum.rest`. It swings without loss, so its plan ends at
 * infinity. The release must lie strictly within 180 degrees of rest, the
 * single libration well about the hanging balance.
 */
export interface IAutoMovieMotionProfilePendulum {
  /** The discriminator. */
  type: "pendulum";

  /** The joint's value at release, degrees. */
  release: number;

  /** The film second of release. */
  start: number;

  /** The swinging body's figures. */
  pendulum: IAutoMovieMotionProfile.IBody;
}
