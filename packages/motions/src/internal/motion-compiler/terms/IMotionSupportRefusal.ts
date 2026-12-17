import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IMotionRefusalBase } from "./IMotionRefusalBase";

/** No place of the pelvis lets every planted limb keep its contact. */
export interface IMotionSupportRefusal extends IMotionRefusalBase {
  /** Discriminator. */
  readonly type: "support";

  /** The end bones of the limbs whose contacts cannot hold together. */
  readonly limbs: readonly AutoMovieHumanoidBone[];
}
