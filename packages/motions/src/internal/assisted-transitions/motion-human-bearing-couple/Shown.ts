import type {
  IAutoMovieMotionHumanCarriedCouplingPose,
} from "@automovie/interface";

/**
 * A bearer as the borne body reads it at a film second.
 */
export type Shown = (
  t: number,
) => IAutoMovieMotionHumanCarriedCouplingPose.IBearer;
