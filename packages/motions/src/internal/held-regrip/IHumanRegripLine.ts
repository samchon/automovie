import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * A site's +X line in the world: a pivot on it and its direction.
 */
export interface IHumanRegripLine {
  pivot: IAutoMovieVector3;
  direction: IAutoMovieVector3;
}
