import type { IAutoMovieMotionHumanBindPartnerRegion } from "./IAutoMovieMotionHumanBindPartnerRegion";
import type { IAutoMovieMotionHumanBindPartnerTarget } from "./IAutoMovieMotionHumanBindPartnerTarget";

/** The tagged second end of the binding; saved records omit the tag. */
export type IAutoMovieMotionHumanBindPartnerLink =
  | IAutoMovieMotionHumanBindPartnerRegion
  | IAutoMovieMotionHumanBindPartnerTarget;
