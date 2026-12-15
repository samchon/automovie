import type { AutoMovieHumanoidRegion } from "../../../skeleton/AutoMovieHumanoidRegion";

/** A support taken on a named patch of the body, such as a shoulder or a hip. */
export interface IAutoMovieMotionHumanBaseSupportRegion {
  /** The variant's tag. */
  type: "region";

  /** The patch that bears. */
  region: AutoMovieHumanoidRegion;
}
