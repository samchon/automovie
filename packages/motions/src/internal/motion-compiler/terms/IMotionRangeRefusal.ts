import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/** The limb reaches the target, but only with a joint outside its range. */
export interface IMotionRangeRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "range";

  /** The joint without an admissible angle. */
  readonly bone: AutoMovieHumanoidBone;
}
