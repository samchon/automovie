import type {
  IAutoMovieMotionHumanBody,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

/**
 * A region's frame on its bone.
 */
export type Surface =
  IAutoMovieMotionHumanBody["surfaces"]["regions"][AutoMovieHumanoidRegion];
