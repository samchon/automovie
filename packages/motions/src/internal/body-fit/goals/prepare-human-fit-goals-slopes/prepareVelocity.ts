import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanFitGoals,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  prepareHumanJacobianVelocity,
} from "../../../arm-trajectory/kinematics/prepareHumanJacobianVelocity";
import { prepareHumanFitGoalsLandmark } from "../prepareHumanFitGoalsLandmark";

/**
 * Mean current rigid-point velocity: the bones give each world point, and
 * every motion reads the same points.
 */
export function prepareVelocity(
  points: IAutoMovieMotionHumanFitGoals.Landmark,
  moves: readonly IAutoMovieMotionHumanJacobian.IMotion["moves"][],
): (
  bones: IAutoMovieResolvedBones,
) => (
  motion: IAutoMovieMotionHumanJacobian.IMotion,
  i: number,
) => IAutoMovieVector3 {
  const parts = points.map((point) => ({
    at: prepareHumanFitGoalsLandmark([point]),
    speeds: moves.map((moved) =>
      prepareHumanJacobianVelocity(moved, point.bone),
    ),
  }));
  const share: number = 1 / points.length;
  return (bones: IAutoMovieResolvedBones) => {
    const placed: IAutoMovieVector3[] = parts.map((part): IAutoMovieVector3 =>
      part.at(bones),
    );
    return (
      motion: IAutoMovieMotionHumanJacobian.IMotion,
      i: number,
    ): IAutoMovieVector3 => {
      const sum: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (let k: number = 0; k < parts.length; ++k) {
        const speed: IAutoMovieVector3 = parts[k]!.speeds[i]!(
          motion,
          placed[k]!,
        );
        sum.x = sum.x + speed.x;
        sum.y = sum.y + speed.y;
        sum.z = sum.z + speed.z;
      }
      return AutoMovieEngineVector3.scale(sum, share);
    };
  };
}
