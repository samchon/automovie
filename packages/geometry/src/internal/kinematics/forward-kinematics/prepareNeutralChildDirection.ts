import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../../math/algebra/AutoMovieGeometryQuaternion";
import { AutoMovieGeometryVector3 } from "../../../math/algebra/AutoMovieGeometryVector3";
import type { AutoMovieGeometryChainFitOperations as Fit } from "../../../motion/chain/AutoMovieGeometryChainFitOperations";
import { AutoMovieGeometryKinematicsOperations as SharedKinematics } from "../../../operations/AutoMovieGeometryKinematicsOperations";
import { AutoMovieGeometrySkeletonBonesOperations } from "../../../operations/AutoMovieGeometrySkeletonBonesOperations";
import type { IPreparedPoseDemand } from "./IPreparedPoseDemand";
type IPreparedRigJoint = SharedKinematics.IPreparedRigJoint;
import type { IPreparedSkeletonRig } from "./IPreparedSkeletonRig";
import { prepareAdmitPreparedJoints } from "./prepareAdmitPreparedJoints";
import { preparePoseDemand } from "./preparePoseDemand";
import { prepareReadPreparedPoseBones } from "./prepareReadPreparedPoseBones";

const multiply = AutoMovieGeometryQuaternion.multiply;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const BONE_INDEX = AutoMovieGeometrySkeletonBonesOperations.BONE_INDEX;
const add = AutoMovieGeometryVector3.add;
const subtract = AutoMovieGeometryVector3.subtract;

/** Read a direct child's displacement when only its parent articulates. */
export function prepareNeutralChildDirection(
  rig: IPreparedSkeletonRig,
  joint: AutoMovieHumanoidBone,
  child: AutoMovieHumanoidBone,
): Fit.NeutralChildDirection | undefined {
  const jointIndex: number = BONE_INDEX[joint];
  const jointRow: number = rig.rows[jointIndex]!;
  const childRow: number = rig.rows[BONE_INDEX[child]]!;
  const { parents, names, rests, offsets } = rig.tables;
  const parentRow: number | undefined = parents[jointRow];
  if (
    parentRow === undefined ||
    parentRow < 0 ||
    parents[childRow] !== jointRow
  )
    return undefined;

  const parent: AutoMovieHumanoidBone = names[parentRow]!;
  const demand: IPreparedPoseDemand = preparePoseDemand(rig, [parent, joint]);
  const fixed: IAutoMovieResolvedBones = prepareReadPreparedPoseBones(
    rig,
    demand,
  ).map(prepareAdmitPreparedJoints(rig)([]), null);
  const origin: IAutoMovieVector3 = fixed[jointIndex]!.worldPosition;
  const parentRotation: IAutoMovieQuaternion =
    fixed[BONE_INDEX[parent]]!.worldRotation;
  const rest: IAutoMovieQuaternion = {
    x: rests[4 * jointRow]!,
    y: rests[4 * jointRow + 1]!,
    z: rests[4 * jointRow + 2]!,
    w: rests[4 * jointRow + 3]!,
  };
  const offset: IAutoMovieVector3 = {
    x: offsets[3 * childRow]!,
    y: offsets[3 * childRow + 1]!,
    z: offsets[3 * childRow + 2]!,
  };
  const admit: IPreparedRigJoint["admit"] = rig.joints[jointIndex]!.admit;
  return ({
    flexion,
    abduction,
    twist,
  }: Pick<
    IAutoMovieJointPose,
    "flexion" | "abduction" | "twist"
  >): IAutoMovieVector3 => {
    const rotation: IAutoMovieQuaternion = multiply(
      parentRotation,
      multiply(rest, admit(flexion, abduction, twist)),
    );
    const position: IAutoMovieVector3 = add(
      origin,
      rotateVector(rotation, offset),
    );
    // Preserve the rounding of a displacement between the two resolved origins.
    return subtract(position, origin);
  };
}
