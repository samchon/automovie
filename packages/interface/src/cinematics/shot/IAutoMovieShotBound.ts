import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieMotionPerformance } from "../../motion/IAutoMovieMotionPerformance";
import type { IAutoMovieShotInstant } from "./IAutoMovieShotInstant";
import type { IAutoMovieShotSecond } from "./IAutoMovieShotSecond";

/** Source endpoint before placement. OpenTimelineIO clip.cpp:161–189. */
export type IAutoMovieShotBound =
  | IAutoMovieShotSecond
  | IAutoMovieShotInstant
  | (IAutoMovieMotionPerformance.IBeat & {
      readonly type: "cue";
      readonly location: IAutoMovieCompilerLocation;
    });
