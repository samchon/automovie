import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/**
 * A prepared trajectory's reader.
 * Parameter t: The carry's time.
 * Parameter posture: The posture there, with the carried arms' goals.
 * Parameter ratio: The carry's ratio there.
 * Returns: The carried posture.
 */
export type HumanArmJointTrajectoryReader = (
  t: number,
  posture: IAutoMovieMotionHumanPosture,
  ratio: number,
) => IAutoMovieMotionHumanPosture;
