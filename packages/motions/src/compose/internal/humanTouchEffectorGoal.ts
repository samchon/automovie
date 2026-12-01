import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanTouchEffector,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { alignHumanHandSurface } from "../../posture/internal/alignHumanHandSurface";
import { humanTouchEffectorLocal } from "./humanTouchEffectorLocal";

/*
 * The arm goal that lays an effector on a contact point against a normal, its
 * along axis on a tangent.
 * Parameter body: The body.
 * Parameter side: The hand.
 * Parameter effector: The effector.
 * Parameter at: The contact point, world.
 * Parameter normal: The region's outward normal, world.
 * Parameter tangent: The tangent the effector's along axis follows, world.
 * Parameter bend: The elbow hint, world.
 * Parameter endOn: Align the ray from the wrist to the actual contact point with
 * the approach. A contact at the wrist keeps its surface normal.
 * Returns: The arm's goal, with the effector as the contact the resolver
 * keeps.
 */
export function humanTouchEffectorGoal(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  effector: IAutoMovieMotionHumanTouchEffector.IEffector,
  at: IAutoMovieVector3,
  normal: IAutoMovieVector3,
  tangent: IAutoMovieVector3,
  bend: IAutoMovieVector3,
  endOn: boolean = false,
): IAutoMovieHumanLimbGoal {
  const rest = humanTouchEffectorLocal(body, side, effector);
  const rotation: IAutoMovieQuaternion = alignHumanHandSurface(
    {
      normal:
        endOn && AutoMovieEngineVector3.length(rest.point) > 0
          ? AutoMovieEngineVector3.normalize(rest.point)
          : rest.normal,
      forward: rest.forward,
    },
    { normal: AutoMovieEngineVector3.scale(normal, -1), forward: tangent },
  );
  return {
    point: AutoMovieEngineVector3.subtract(
      at,
      AutoMovieEngineQuaternion.rotateVector(rotation, rest.point),
    ),
    rotation,
    bend,
    ...(AutoMovieEngineVector3.length(rest.point) < 1e-9
      ? {}
      : { contact: rest.point }),
  };
}
