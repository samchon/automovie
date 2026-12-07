import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * A region of a body's surfaces.
 */
export type Surface =
  IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion];
