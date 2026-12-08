import { MOTION_TRAJECTORY_INTEGRATION_STEP } from "./integration/MOTION_TRAJECTORY_INTEGRATION_STEP";

/** Return the default fixed integration step in seconds. */
export function integrateMotionTrajectoryStepImplementation(): number {
  return MOTION_TRAJECTORY_INTEGRATION_STEP;
}
