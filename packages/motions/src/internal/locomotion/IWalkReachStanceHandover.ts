import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A heel-strike stance's forefoot rocker, prepared on its first hip.
 */
export interface IWalkReachStanceHandover {
  /**
   * The flat foot's ankle, world metres.
   */
  flat: IAutoMovieVector3;

  /**
   * The leg's length, hip to ankle, metres: the reach the flat foot must lie
   * within.
   */
  span: number;

  /**
   * The foot pitched about its ball, degrees negative heel up.
   */
  at: (degrees: number) => IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The pitch the heel rises to under a hip from a flat foot.
   */
  rise: (hip: IAutoMovieVector3, pitch: number, dorsalAt?: number) => number;

  /**
   * The ball in the foot's frame, the contact while the heel is up.
   */
  contact: IAutoMovieVector3;
}
