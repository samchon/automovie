import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieMotionHumanHand } from "@automovie/interface";

/**
 * Close on the displayed wrist when it can hold the part within the site bounds.
 *
 * The declared grasp retains priority when the fit reaches its target. Test the
 * displayed digit closure only after its position and attitude qualify.
 * GraspIt closes its fingers on the reached hand pose (83a6d4c,
 * `src/EGPlanner/energy/autoGraspQualityEnergy.cpp`). MoveIt permits an approximate
 * grasp IK result (5399d299, `KinematicsQueryOptions::return_approximate_solution`).
 */
export function selectGripClosingWrist(
  asked: IAutoMovieMotionHumanHand.IWrist,
  shown: IAutoMovieMotionHumanHand.IWrist,
  miss: number,
  tolerance: number,
  closes: (wrist: IAutoMovieMotionHumanHand.IWrist) => boolean,
): IAutoMovieMotionHumanHand.IWrist {
  return miss > tolerance &&
    AutoMovieEngineVector3.distance(shown.point, asked.point) <=
      AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineQuaternion.angle(shown.rotation, asked.rotation) <=
      (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180 &&
    closes(shown)
    ? shown
    : asked;
}
