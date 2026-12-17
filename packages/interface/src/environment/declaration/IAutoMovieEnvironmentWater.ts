import type { IAutoMovieEnvironmentFinish } from "./IAutoMovieEnvironmentFinish";
import type { IAutoMovieEnvironmentGrade } from "./IAutoMovieEnvironmentGrade";
import type { IAutoMovieEnvironmentOutline } from "./IAutoMovieEnvironmentOutline";

/** Still water with a level shore, on which nobody walks. */
export interface IAutoMovieEnvironmentWater {
  /** Id, unique among the terrain's pads, paths, waters and points. */
  id: string;

  /** Its surface, strictly inside the parcel. */
  outline: IAutoMovieEnvironmentOutline;

  /** Its level in the terrain's frame, metres. */
  height: number;

  /** How the shore returns to the relief. */
  grade: IAutoMovieEnvironmentGrade;

  /** Its face. */
  finish: IAutoMovieEnvironmentFinish;
}
