import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFoot,
} from "@automovie/interface";

/**
 * Each foot's placement, world frame.
 */
export type Feet = Readonly<
  Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
>;
