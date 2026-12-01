import type { AutoMovieHumanForceSite } from "./AutoMovieHumanForceSite";
import type { IAutoMovieMotionHumanSustainedForce } from "./IAutoMovieMotionHumanSustainedForce";

/** A sustained force as authored, its site and value in any accepted form. */
export interface IAutoMovieMotionHumanForceSustainedInput
  extends Omit<IAutoMovieMotionHumanSustainedForce, "at" | "force"> {
  /** Where the force acts; an untagged site is tagged in preparation. */
  at: AutoMovieHumanForceSite.Input;

  /** The force value over film time, tagged during preparation. */
  force: IAutoMovieMotionHumanSustainedForce.ValueInput;
}
