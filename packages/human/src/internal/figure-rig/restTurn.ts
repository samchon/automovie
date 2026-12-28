import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import { HUMAN_JOINT_TABLE } from "../model/HUMAN_JOINT_TABLE";
import { armBall } from "./armBall";

/**
 * How the joint of a part turns from the T-pose, in which the person was measured, to the
 * rest of the rig, in which the arms hang.
 *
 * Whatever moves by the rig of a person rests by this turn, or it stands apart from the rig.
 */
export function restTurn(bone: string): IAutoMovieQuaternion {
  const record = HUMAN_JOINT_TABLE.get(bone);
  return record?.part === "UpperArm" && record.side !== null
    ? armBall(record.side).rotation
    : AutoMovieGeometryQuaternion.identity();
}
