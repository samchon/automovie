import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IPosedRig } from "./IPosedRig";
import type { IRigPoseFault } from "./IRigPoseFault";

/** One settled request, before twisting followers or fitting chains to floors. */
export interface IRigPoseInspection {
  /** Settled values in rig coordinate order. */
  readonly values: ArrayLike<number>;

  /** What the rig did not take as asked, in the order of `checkRigPose`. */
  readonly faults: readonly IRigPoseFault[];

  /** Place independent links and values, respecting the same held links as `pose`. */
  readonly place: (
    held?: ReadonlyMap<string, IAutoMovieRigidTransform>,
  ) => IPosedRig;
}
