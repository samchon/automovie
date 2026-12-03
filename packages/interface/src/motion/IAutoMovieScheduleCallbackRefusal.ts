import type { IAutoMovieScheduleLaws } from "./IAutoMovieScheduleLaws";
import type { IAutoMovieScheduleSite } from "./IAutoMovieScheduleSite";

/** The original value thrown by a production law during placement. */
export interface IAutoMovieScheduleCallbackRefusal {
  readonly success: false;
  readonly type: "callback";
  /** The production operation that threw. */
  readonly axis: Exclude<keyof IAutoMovieScheduleLaws, "cues">;
  readonly error: unknown;
  readonly site: IAutoMovieScheduleSite;
}
