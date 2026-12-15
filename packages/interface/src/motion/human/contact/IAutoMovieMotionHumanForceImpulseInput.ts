import type { IAutoMovieHumanForceSite } from "./IAutoMovieHumanForceSite";
import type { IAutoMovieMotionHumanImpulse } from "../templates/interaction/IAutoMovieMotionHumanImpulse";

/** An impulse as authored, its site in any accepted form. */
export interface IAutoMovieMotionHumanForceImpulseInput extends Omit<
  IAutoMovieMotionHumanImpulse,
  "at"
> {
  /** Where the impulse acts; an untagged site is tagged in preparation. */
  at: IAutoMovieHumanForceSite.Input;
}
