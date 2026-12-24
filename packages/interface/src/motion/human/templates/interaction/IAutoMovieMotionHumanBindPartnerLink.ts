import type { IAutoMovieMotionHumanBindPartnerRegion } from "./IAutoMovieMotionHumanBindPartnerRegion";
import type { IAutoMovieMotionHumanBindPartnerTarget } from "./IAutoMovieMotionHumanBindPartnerTarget";

/**
 * The second end of the binding.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export type IAutoMovieMotionHumanBindPartnerLink =
  | IAutoMovieMotionHumanBindPartnerRegion
  | IAutoMovieMotionHumanBindPartnerTarget;
