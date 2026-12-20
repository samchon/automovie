import type { IAutoMovieMotionActionForce } from "./IAutoMovieMotionActionForce";
import type { IAutoMovieMotionHumanSustainedForce } from "./human/templates/interaction/IAutoMovieMotionHumanSustainedForce";
import type { IAutoMovieMotionHumanSustainedForceConstant } from "./human/templates/interaction/IAutoMovieMotionHumanSustainedForceConstant";

/** World newtons over a film interval, constant or read from a named action. */
export interface IAutoMovieMotionSustainedForce
  extends Omit<IAutoMovieMotionHumanSustainedForce, "force"> {
  readonly force: IAutoMovieMotionHumanSustainedForceConstant | IAutoMovieMotionActionForce;
}
