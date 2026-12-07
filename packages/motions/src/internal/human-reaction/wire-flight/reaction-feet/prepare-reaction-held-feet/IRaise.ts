import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * What a held foot's heel rise reads from the entry: its ball on the floor,
 * world metres, and its leg's full length, metres.
 */
export interface IRaise {
  /**
   * The ball's contact point, world metres.
   */
  ball: IAutoMovieVector3;
  /**
   * The thigh's and the shank's length together, metres.
   */
  length: number;
}
