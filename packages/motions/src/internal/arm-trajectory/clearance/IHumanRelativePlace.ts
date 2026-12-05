import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A point and a turn relative to a carrier.
 */
export interface IHumanRelativePlace {
  /**
   * The point, metres.
   */
  point: IAutoMovieVector3;

  /**
   * The turn.
   */
  turn: IAutoMovieQuaternion;
}
