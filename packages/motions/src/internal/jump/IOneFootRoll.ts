import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/** The rolled foot of a one-foot support at a heel weight. */
export interface IOneFootRoll {
  placement: IAutoMovieMotionHumanFoot.IPlacement;
  flexion: number;
  offset: IAutoMovieVector3;
}
