import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedInput,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "./IHumanInputSpeed";

/**
 * A limb whose tracks are certified clear of their own body.
 */
export interface IHumanLimbCertificate {
  /** The limb. */
  limb: AutoMovieHumanLimb;

  /** The input its goals are in; none when they are in the world. */
  input?: IAutoMovieMotionHumanPreparedInput;

  /** The inputs that move; one left out is still. */
  speeds: readonly IHumanInputSpeed[];

  /** The bones the limb touches by intent. */
  touches: readonly AutoMovieHumanoidBone[];
}
