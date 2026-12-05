import type { IAutoMovieScheduleLaws } from "./IAutoMovieScheduleLaws";
import type { IAutoMovieScheduleSite } from "./IAutoMovieScheduleSite";

/** The original value thrown by a production law during placement. */
export interface IAutoMovieScheduleCallbackRefusal {
  /** Marks a refused placement. */
  readonly success: false;
  /** Discriminates a thrown production law. */
  readonly type: "callback";
  /** The production operation that threw. */
  readonly axis: Exclude<keyof IAutoMovieScheduleLaws, "cues">;
  /** The thrown value, unchanged. */
  readonly error: unknown;
  /** The authored placement that requested the operation. */
  readonly site: IAutoMovieScheduleSite;
}
