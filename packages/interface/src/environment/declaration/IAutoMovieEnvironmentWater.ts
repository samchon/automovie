import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** Still water with a level shore, on which nobody walks. */
export interface IAutoMovieEnvironmentWater {
  /** Id, unique among the terrain's waters. */
  id: string;

  /** Its surface, strictly inside the parcel. */
  outline: IAutoMovieEnvironmentOutline;

  /** Its level in the terrain's frame, metres. */
  height: number;

  /**
   * How deep its bed lies under its level, the same everywhere, metres. When absent,
   * the bed is not known, and no plant stands in it.
   *
   * @minimum 0
   */
  depth?: number;

  /** How the shore returns to the relief. */
  grade: IAutoMovieEnvironmentGrade;

  /** Its face. */
  finish: IAutoMovieEnvironmentFinish;

  /** Optional region path containing or naming this water body. */
  readonly region?: readonly [string, ...string[]];
}
