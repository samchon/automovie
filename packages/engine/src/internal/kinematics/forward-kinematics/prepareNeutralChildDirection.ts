import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex } from "../../../kinematics/AutoMovieEngineBoneIndex";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

/** Read a direct child's displacement when only its parent articulates. */
export function prepareNeutralChildDirection(
  rig: IPreparedSkeletonRig,
  joint: AutoMovieHumanoidBone,
  child: AutoMovieHumanoidBone,
): NeutralChildDirection | undefined {
  const jointIndex = AutoMovieEngineBoneIndex[joint];
  const jointRow = rig.rows[jointIndex]!;
  const childRow = rig.rows[AutoMovieEngineBoneIndex[child]]!;
  const { parents, names, rests, offsets } = rig.tables;
  const parentRow = parents[jointRow];
  if (parentRow === undefined || parentRow < 0 || parents[childRow] !== jointRow)
    return undefined;

  const parent = names[parentRow]!;
  const demand = preparePoseDemand(rig, [parent, joint]);
  const fixed = prepareReadPreparedPoseBones(rig, demand).map(
    prepareAdmitPreparedJoints(rig)([]),
    null,
  );
  const origin = fixed[jointIndex]!.worldPosition;
  const parentRotation = fixed[AutoMovieEngineBoneIndex[parent]]!.worldRotation;
  const rest: IAutoMovieQuaternion = {
    x: rests[4 * jointRow]!, y: rests[4 * jointRow + 1]!,
    z: rests[4 * jointRow + 2]!, w: rests[4 * jointRow + 3]!,
  };
  const offset: IAutoMovieVector3 = {
    x: offsets[3 * childRow]!, y: offsets[3 * childRow + 1]!, z: offsets[3 * childRow + 2]!,
  };
  const admit = rig.joints[jointIndex]!.admit;
  return ({ flexion, abduction, twist }) => {
    const rotation = AutoMovieEngineQuaternion.multiply(
      parentRotation,
      AutoMovieEngineQuaternion.multiply(rest, admit(flexion, abduction, twist)),
    );
    const position = AutoMovieEngineVector3.add(
      origin,
      AutoMovieEngineQuaternion.rotateVector(rotation, offset),
    );
    // Preserve the rounding of a displacement between the two resolved origins.
    return AutoMovieEngineVector3.subtract(position, origin);
  };
}

export type NeutralChildDirection = (
  angles: Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">,
) => IAutoMovieVector3;
