import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/** An earlier operation already fixes bones the term has to move. */
export interface IMotionFixedRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "fixed";

  /** The address of the operand that fixes them. */
  readonly by: string;

  /** The bones both claim. */
  readonly bones: readonly AutoMovieHumanoidBone[];
}
