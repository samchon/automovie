import type { IAutoMovieMotionHumanDive } from "@automovie/interface";

/**
 * What `dive.plan` prepared for its `contacts`.
 */
export interface IPrepared {
  /**
   * The `ratio` `dive.plan` prepared.
   */
  ratio: (t: number) => number;

  /**
   * The `crouch` `dive.plan` prepared.
   */
  crouch: number;

  /**
   * The `kind` `dive.plan` prepared.
   */
  kind: IAutoMovieMotionHumanDive.Kind;

  /**
   * The `travel` `dive.plan` prepared.
   */
  travel: number;

  /**
   * The `toLeft` `dive.plan` prepared.
   */
  toLeft: number;
}
