import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

/**
 * A region of a body's surfaces.
 */
export type Surface =
  IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion];
