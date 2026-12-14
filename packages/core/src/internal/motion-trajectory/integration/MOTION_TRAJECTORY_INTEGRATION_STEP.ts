/**
 * Default integration step in seconds. At this step the classical method's
 * error stays far below a millimetre for the planned motions (#3424).
 */
export const MOTION_TRAJECTORY_INTEGRATION_STEP: number = 1 / 60;
