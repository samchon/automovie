import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IBodyFreedom } from "../body-solve/IBodyFreedom";

/** One way a hand closes on a handle, and what that way leaves open. */
export interface IGripArrangement {
  /** The hand's grip socket in the frame of the handle. */
  readonly socket: IAutoMovieRigidTransform;
  /** How the socket may still move on the handle, each motion in the handle's frame. */
  readonly motions: readonly IBodyFreedom.IMotion[];
}
