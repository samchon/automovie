import type { IAutoMovieRenderStyleCartoon } from "./IAutoMovieRenderStyleCartoon";
import type { IAutoMovieRenderStyleRealistic } from "./IAutoMovieRenderStyleRealistic";

/**
 * How a scene is drawn, whatever it shows.
 *
 * Only the beauty picture follows it. Shapes, poses, lights, cameras and every
 * guide pass stay the same.
 */
export type IAutoMovieRenderStyle =
  | IAutoMovieRenderStyleRealistic
  | IAutoMovieRenderStyleCartoon;
