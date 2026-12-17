import type {
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

/** Retain the clock while its end still matches the playable descent. */
export interface IFallPrefix {
  readonly part: IAutoMovieMotionHumanPreparedPart;
  readonly phases?: IAutoMovieMotionHumanPhases<"start" | "descent" | "end">;
}
