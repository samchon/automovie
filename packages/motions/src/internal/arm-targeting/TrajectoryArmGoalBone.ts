import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The bones of an arm whose angles the trajectory writes.
 */
export type TrajectoryArmGoalBone = `${AutoMovieHumanSide}${"UpperArm" | "LowerArm" | "Hand"}`;
