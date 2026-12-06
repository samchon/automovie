import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The flight's actual touchdown attitude: centre, world axis and angle in
 * degrees.
 */
export interface IJumpAirborneTouchdown {
  /**
   * The touchdown centre the turn is about, world metres.
   */
  about: IAutoMovieVector3;

  /**
   * The turn's unit axis, world.
   */
  axis: IAutoMovieVector3;

  /**
   * The turn's angle, degrees.
   */
  angle: number;
}
