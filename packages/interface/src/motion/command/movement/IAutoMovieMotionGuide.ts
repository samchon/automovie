import type { IAutoMovieMotionGuideLeader } from "./IAutoMovieMotionGuideLeader";
import type { IAutoMovieMotionGuideTrajectory } from "./IAutoMovieMotionGuideTrajectory";

/**
 * What a vehicle follows.
 *
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
export type IAutoMovieMotionGuide = IAutoMovieMotionGuideLeader | IAutoMovieMotionGuideTrajectory;
