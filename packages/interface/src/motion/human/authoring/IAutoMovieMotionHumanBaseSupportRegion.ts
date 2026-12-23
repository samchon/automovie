import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/**
 * A support taken on a named patch of the body, such as a shoulder or a hip.
 *
 * @todo Waits for the engine to play a declaration of joint tracks, contacts
 *   and constraints over any rig. Then that declaration replaces this type, and
 *   the name of an act is only its title.
 */
export interface IAutoMovieMotionHumanBaseSupportRegion {
  /** The variant's tag. */
  type: "region";

  /** The patch that bears. */
  region: AutoMovieHumanoidRegion;
}
