import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareOffset as humanHandPrepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareHumanElbowPath } from "../../posture-curves/prepareHumanElbowPath";
import { prepareWardrobeGripGoal } from "./prepareWardrobeGripGoal";

/**
 * Prepare elbow hints over a bound path, keeping the exact grip geometry.
 */
export function prepareWardrobeArm(
  body: IAutoMovieMotionHumanBody,
  base: (t: number) => IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
  path: (t: number) => IAutoMovieRigidTransform,
  duration: number,
  knots: readonly number[],
): (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
) => IAutoMovieMotionHumanPosture {
  const site: IAutoMovieVector3 = humanHandPrepareOffset(
    body,
    side,
    "grip",
  )().point;
  const goal: ReturnType<typeof prepareWardrobeGripGoal> = prepareWardrobeGripGoal(
    side,
    site,
  );
  function wrist(target: IAutoMovieRigidTransform): IAutoMovieVector3 {
    return AutoMovieEngineVector3.subtract(
      target.position,
      AutoMovieEngineQuaternion.rotateVector(target.rotation, site),
    );
  }
  const elbow: (t: number) => IAutoMovieVector3 = prepareHumanElbowPath(
    duration,
    knots,
    { body, side, fallback: "hang" },
    (t: number) => {
      const target: IAutoMovieRigidTransform = path(t);
      return {
        posture: base(t),
        point: wrist(target),
        rotation: target.rotation,
      };
    },
  );
  return (
    posture: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const target: IAutoMovieRigidTransform = path(t);
    return goal(posture, wrist(target), target.rotation, elbow(t));
  };
}
