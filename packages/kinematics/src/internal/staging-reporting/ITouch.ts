import type { IAutoMovieMotionInterval } from "@automovie/interface";

import type { ITouchLink } from "./ITouchLink";

/** Links that may touch, because something that the author stated brings them together. */
export interface ITouch {
  readonly a: readonly ITouchLink[];
  readonly b: readonly ITouchLink[];

  /** Its time with the way to it and the way from it. */
  readonly interval: IAutoMovieMotionInterval;

  /** The seconds of the touch itself. */
  readonly core: IAutoMovieMotionInterval;

  /**
   * What brings them together. Another way may be sought before and after a relation
   * and before a goal.
   */
  readonly by: "relation" | "goal";

  /** Metres by which both surfaces give way at most, or 0 where neither states it. */
  readonly depth: number;
}
