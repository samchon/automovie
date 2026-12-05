import type { IAutoMovieMotionHumanWalkGait } from "@automovie/interface";

/**
 * The pelvis's mean drop below a walk's and its vertical oscillation, hip
 * heights (provisional: race walkers flatten the centre of mass's path).
 */
export const HUMAN_RACE_GAIT_BOB: Readonly<
  NonNullable<IAutoMovieMotionHumanWalkGait["bob"]>
> = {
  mean: -0.015,
  amplitude: 0.01,
};
