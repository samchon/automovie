import type { IAutoMovieMotionPerformance } from "./IAutoMovieMotionPerformance";

/** Begin after the last named action exits, including the selected overlays. */
export interface IAutoMovieMotionActionJoin {
  readonly type: "join";
  readonly after: readonly [IAutoMovieMotionPerformance.IActionKey, ...IAutoMovieMotionPerformance.IActionKey[]];
}
