import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanPreparedLimb,
} from "@automovie/interface";

import type { IHumanInputSpeed } from "./IHumanInputSpeed";

/*
 * A limb track to certify clear of its own body over a span.
 */
export interface IHumanLimbCertificate {
  /* The track. */
  track: IAutoMovieMotionHumanPreparedLimb;

  /* The input its goals are in; none when they are in the world. */
  input?: IAutoMovieMotionHumanPreparedInput;

  /* The inputs that move; one left out is still. */
  speeds: readonly IHumanInputSpeed[];

  /* The bones the limb touches by intent. */
  touches: readonly AutoMovieHumanoidBone[];

  /* The first second certified. */
  from: number;

  /* The last. */
  to: number;
}
