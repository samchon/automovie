import type { IAutoMovieMotionHumanSustainedForce } from "../templates/interaction/IAutoMovieMotionHumanSustainedForce";
import type { IAutoMovieHumanForceSite } from "./IAutoMovieHumanForceSite";

/**
 * A sustained force as authored, its site and value in any accepted form.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanForceSustainedInput extends Omit<
  IAutoMovieMotionHumanSustainedForce,
  "at" | "force"
> {
  /** Where the force acts; an untagged site is tagged in preparation. */
  at: IAutoMovieHumanForceSite.Input;

  /** The force value over film time, tagged during preparation. */
  force: IAutoMovieMotionHumanSustainedForce.IValueInput;
}
