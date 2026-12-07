import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A digit in one hand shape and its tip's height above the key plane. */
export interface IClearance {
  joints: IAutoMovieMotionHumanPosture["joints"];

  /** Its tip in the hand's frame, metres. */
  tip: IAutoMovieVector3;

  /** Metres above the key plane. */
  height: number;
}
