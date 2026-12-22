import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IArmSwivelLimit } from "./IArmSwivelLimit";
import type { IJointSwivelBreaks } from "./IJointSwivelBreaks";

/** One joint of one pose, read over the swivel turn. */
export interface ISweptJoint extends IJointSwivelBreaks {
  /** The joint's bone. */
  readonly bone: AutoMovieHumanoidBone;

  /** The limits exceeded past the tolerance at a swivel. */
  readonly read: (swivel: number) => IArmSwivelLimit[];
}
