import type { IAutoMovieMotionPerformance } from "./IAutoMovieMotionPerformance";

/** Read a world force in newtons from a named action output. */
export interface IAutoMovieMotionActionForce {
  readonly type: "action";
  readonly source: IAutoMovieMotionPerformance.IActionKey;
  readonly output: string;
}
