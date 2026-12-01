import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanTrunkPoseHingeRoom } from "./humanTrunkPoseHingeRoom";
import type { IHumanTrunkPoseAxis } from "./IHumanTrunkPoseAxis";
import { humanTrunkPoseAxis } from "./humanTrunkPoseAxis";

/*
 * The forward hinge about the hip joints' axis that carries a point of the
 * trunk nearest a goal, within the hip flexion the legs leave: the point
 * moves on a circle about the axis, so the nearest place is where its part
 * across the axis points at the goal's, `atan2(d · (axis × s⊥), d · s⊥)`,
 * clamped to the room.
 * Parameter body: The body.
 * Parameter posture: The posture hinged.
 * Parameter carried: The point carried by the trunk, world metres.
 * Parameter goal: The goal, world metres.
 * Returns: Degrees, from 0 to the hip room.
 */
export function humanTrunkPoseHingeNearest(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  carried: IAutoMovieVector3,
  goal: IAutoMovieVector3,
): number {
  const hip: IHumanTrunkPoseAxis = humanTrunkPoseAxis(body, posture);
  const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    carried,
    hip.point,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    s,
    AutoMovieEngineVector3.scale(
      hip.axis,
      AutoMovieEngineVector3.dot(s, hip.axis),
    ),
  );
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal,
    hip.point,
  );
  const centre: number =
    (Math.atan2(
      AutoMovieEngineVector3.dot(
        d,
        AutoMovieEngineVector3.cross(hip.axis, across),
      ),
      AutoMovieEngineVector3.dot(d, across),
    ) *
      180) /
    Math.PI;
  return Math.min(humanTrunkPoseHingeRoom(body, posture), Math.max(0, centre));
}
