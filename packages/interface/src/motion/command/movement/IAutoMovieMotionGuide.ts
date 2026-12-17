import type { IAutoMovieMotionGuideLeader } from "./IAutoMovieMotionGuideLeader";
import type { IAutoMovieMotionGuideTrajectory } from "./IAutoMovieMotionGuideTrajectory";

/** What a vehicle follows. */
export type IAutoMovieMotionGuide = IAutoMovieMotionGuideLeader | IAutoMovieMotionGuideTrajectory;
