import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareHipJoints } from "../rider-placement/equestrian/prepareHipJoints";
import { bendLowerStoopReach } from "./bendLowerStoopReach";
import { sunk } from "./sunk";

/**
 * How far a stoop sinks its root, metres, -Infinity when no leg asks it: at the
 * least of the two legs, the hip comes down to the distance from its ankle that
 * the standing distance gives at that ratio of the deepest stoop.
 */
export function prepareStoop(
  body: IAutoMovieMotionHumanBody,
): (
  posture: IAutoMovieMotionHumanPosture,
  placed: IAutoMovieMotionHumanPosture,
  leftAnkle: IAutoMovieVector3,
  rightAnkle: IAutoMovieVector3,
  ratio: number,
) => number {
  const deepest: number = bendLowerStoopReach(body);
  const hipsOf: ReturnType<typeof prepareHipJoints> = prepareHipJoints(body);
  return (
    posture: IAutoMovieMotionHumanPosture,
    placed: IAutoMovieMotionHumanPosture,
    leftAnkle: IAutoMovieVector3,
    rightAnkle: IAutoMovieVector3,
    ratio: number,
  ): number => {
    const standing: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
      posture.root,
      humanPostureHeading(posture),
      posture.joints.hips,
    );
    const lowered: ReturnType<ReturnType<typeof prepareHipJoints>> = hipsOf(
      placed.root,
      humanPostureHeading(placed),
      placed.joints.hips,
    );
    return Math.min(
      sunk(standing.left, lowered.left, leftAnkle, deepest, ratio),
      sunk(standing.right, lowered.right, rightAnkle, deepest, ratio),
    );
  };
}
