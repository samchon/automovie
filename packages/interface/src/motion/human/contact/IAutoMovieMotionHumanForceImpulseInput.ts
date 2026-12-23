import type { IAutoMovieMotionHumanImpulse } from "../templates/interaction/IAutoMovieMotionHumanImpulse";
import type { IAutoMovieHumanForceSite } from "./IAutoMovieHumanForceSite";

/**
 * An impulse as authored, its site in any accepted form.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanForceImpulseInput extends Omit<
  IAutoMovieMotionHumanImpulse,
  "at"
> {
  /** Where the impulse acts; an untagged site is tagged in preparation. */
  at: IAutoMovieHumanForceSite.Input;
}
