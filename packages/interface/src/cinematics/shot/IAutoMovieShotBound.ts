import type { IAutoMovieCompilerLocation } from "../../compiler";
import type { IAutoMovieMotionPerformance } from "../../motion/IAutoMovieMotionPerformance";
import type { IAutoMovieProductionFrameRate } from "../../production";
import type { IAutoMovieShotInstant } from "./IAutoMovieShotInstant";
import type { IAutoMovieShotSecond } from "./IAutoMovieShotSecond";

/** Source endpoint before placement. OpenTimelineIO clip.cpp:161–189. */
export type IAutoMovieShotBound =
  | IAutoMovieShotSecond
  | {
      /** Exact film boundary. Do not convert through rounded display seconds. */
      readonly type: "frame";
      readonly frame: number;
      readonly rate: IAutoMovieProductionFrameRate;
      readonly location: IAutoMovieCompilerLocation;
    }
  | IAutoMovieShotInstant
  | (IAutoMovieMotionPerformance.IBeat & {
      readonly type: "cue";
      readonly location: IAutoMovieCompilerLocation;
    });
