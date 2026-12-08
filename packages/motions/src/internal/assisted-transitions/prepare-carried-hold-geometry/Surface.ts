import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

/**
 * A region's frame on its bone.
 */
export type Surface =
  IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion];
