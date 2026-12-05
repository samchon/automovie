import { HUMAN_ARM_PLANNED_STEP } from "../arm-pose-planning/HUMAN_ARM_PLANNED_STEP";

/**
 * The frame grid, seconds: the finest the optimiser's waypoints are spaced
 * (`HumanArmTrajectory`), the trajectory's instants and the grid a law's arm
 * chain continues on (`AutoMovieMotionHumanArmChain`): the optimiser's own
 * waypoint spacing, not a value of its own.
 */
export const HUMAN_ARM_TRAJECTORY_STEP: number = HUMAN_ARM_PLANNED_STEP;
