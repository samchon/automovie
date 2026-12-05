import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The curl and the slide it adds.
 */
export interface ICurl {
  /**
   * Forward flexion of the lumbar joint, clinical degrees.
   */
  flexion: number;

  /**
   * The slide's correction across the floor along the partner's back, world
   * metres.
   */
  shift: IAutoMovieVector3;
}
