import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * One palm's place on the other upper arm, world.
 */
export interface IPlace {
  /**
   * The palm's place, metres.
   */
  point: IAutoMovieVector3;

  /**
   * The place's frame turn: +Y the skin's normal, +Z the fingers.
   */
  frame: IAutoMovieQuaternion;

  /**
   * The hand's turn laid on that frame.
   */
  hand: IAutoMovieQuaternion;
}
