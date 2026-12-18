import type {
  IAutoMovieMotionHumanSeated,
  IAutoMovieVector3,
} from "@automovie/interface";

/** A capture seat whose front edge and heading are known before playback. */
export interface IPlacedSeat extends IAutoMovieMotionHumanSeated.ISeat {
  at: IAutoMovieVector3;
  yaw: number;
}
