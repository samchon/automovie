import type { IAutoMovieMotionActionForce } from "./IAutoMovieMotionActionForce";
import type { IAutoMovieMotionHumanSustainedForce } from "./human/templates/interaction/IAutoMovieMotionHumanSustainedForce";
import type { IAutoMovieMotionHumanSustainedForceConstant } from "./human/templates/interaction/IAutoMovieMotionHumanSustainedForceConstant";

/**
 * World newtons over a film interval, constant or read from a named action.
 *
 * @todo Waits for the engine to publish, for the identifier of any entity, one
 *   compiled motion of joint tracks, contacts, attachments and events. Then
 *   that one record replaces this type.
 */
export interface IAutoMovieMotionSustainedForce extends Omit<
  IAutoMovieMotionHumanSustainedForce,
  "force"
> {
  readonly force: IAutoMovieMotionHumanSustainedForceConstant | IAutoMovieMotionActionForce;
}
