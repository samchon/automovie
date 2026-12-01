import type {
  IAutoMovieMotionHumanPosture,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

/*
 * One support interval's writer between its two keys.
 */
export interface ISupportInterval {
  /*
   * The posture at an interior progress and the material at the action's
   * actual second.
   */
  write(
    w: number,
    seconds: number,
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture;
}
