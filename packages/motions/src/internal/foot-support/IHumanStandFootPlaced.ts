import type {
  IAutoMovieMotionHumanFoot,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A foot the entry left unplanted, set down at its rest place.
 */
export interface IHumanStandFootPlaced {
  type: "placed";

  /**
   * Where it stands, world metres.
   */
  placement: IAutoMovieMotionHumanFoot.IPlacement;

  /**
   * The bearing offset in the foot's frame, metres.
   */
  contact: IAutoMovieVector3;
}
