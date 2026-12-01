import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * A prepared trajectory's reader.
 * Parameter seconds: The carry's second.
 * Parameter posture: That second's posture, with the carried arms' goals.
 * Parameter share: That second's share.
 * Returns: The carried posture.
 */
export type HumanArmJointTrajectoryReader = (
  seconds: number,
  posture: IAutoMovieMotionHumanPosture,
  share: number,
) => IAutoMovieMotionHumanPosture;
