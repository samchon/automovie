import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieSeededChainFit,
} from "@automovie/interface";

import { prepareFitHumanLimb } from "../arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanLimbGoalWorld } from "../limb-chain-placement/prepareHumanLimbGoalWorld";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";

/*
 * Fit a fixed contact's wrist at its placed frame. The offset point and the
 * wrist attitude are both held, so the point-only contact re-aim cannot serve
 * this goal. Read the result from FK: an available two-bone correction, like
 * the clamped correction of ozz IKTwoBoneJob (744eb9d9), does not by itself
 * report a reached target.
 */
export function prepareFitHumanFixedWrist(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
): (
  pose: IAutoMoviePose,
  goal: IAutoMovieHumanLimbGoal,
  placed: readonly AutoMovieHumanSide[],
) => IFixedWrist {
  const limb = `${side}Arm` as const;
  const fit = prepareFitHumanLimb(body, limb);
  const world = prepareHumanLimbGoalWorld(body, limb);
  const hand = `${side}Hand` as const;
  const bone: number = AutoMovieEngineBoneIndex[hand];
  const read = preparePoseBones(body, [hand]);
  return (pose, goal, placed) => {
    const { contact: _pointOnly, ...wristGoal } = world(pose, goal);
    const fitted: IAutoMovieSeededChainFit = fit(pose, wristGoal, placed);
    const wrist: IAutoMovieResolvedBone = read(fitted.pose)[bone]!;
    const miss: number = AutoMovieEngineVector3.distance(
      wristGoal.point,
      wrist.worldPosition,
    );
    const degrees: number =
      wristGoal.rotation === undefined
        ? Infinity
        : (AutoMovieEngineQuaternion.angle(wristGoal.rotation, wrist.worldRotation) *
            180) /
          Math.PI;
    return {
      fitted,
      miss,
      degrees,
      held:
        fitted.seed !== null &&
        (fitted.value?.overshoot ?? 0) === 0 &&
        miss <= AutoMovieEngineFilmTolerance.REFINEMENT &&
        degrees <= AutoMovieEngineRomTolerance,
    };
  };
}

interface IFixedWrist {
  fitted: IAutoMovieSeededChainFit;
  miss: number;
  degrees: number;
  held: boolean;
}
