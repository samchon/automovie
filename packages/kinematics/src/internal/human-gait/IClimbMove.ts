import type { IAutoMovieMotionHumanSupport, IAutoMovieRigidTransform } from "@automovie/interface";

import type { IGaitRoot } from "./IGaitRoot";

/** One limb's change of hold, or the body's own motion over the holds it has. */
export interface IClimbMove {
  /** The limb that moves; none when only the body does. */
  effector?: IAutoMovieMotionHumanSupport.Part;

  /** The new hold, `null` when the pose decides it. The limb lets go when absent. */
  place?: IAutoMovieRigidTransform | null;

  /** Seconds at the body's own pace. */
  seconds: number;

  /** The root once the move has ended. */
  root: IGaitRoot;
}
