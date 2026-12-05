import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Where a ray that finds a palm's place behind the head starts, world metres,
 * and its unit direction.
 */
export interface IHumanBehindHeadRay {
  from: IAutoMovieVector3;
  direction: IAutoMovieVector3;
}
