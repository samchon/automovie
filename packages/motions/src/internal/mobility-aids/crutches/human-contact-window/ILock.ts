import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A foot's lock after a sample.
 */
export interface ILock {
  /**
   * Whether the toe is in contact.
   */
  state: boolean;

  /**
   * Whether the toe is locked.
   */
  held: boolean;

  /**
   * The locked point.
   */
  point: IAutoMovieVector3;

  /**
   * The animated toe.
   */
  target: IAutoMovieVector3;

  /**
   * The blend's offset.
   */
  offsetX: IAutoMovieVector3;

  /**
   * The offset's velocity.
   */
  offsetV: IAutoMovieVector3;
}
