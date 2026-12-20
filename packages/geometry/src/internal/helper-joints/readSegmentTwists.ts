import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
} from "@automovie/interface";

import { inverse, multiply, normalize } from "../rotation/quaternion";
import type { IHelperSegmentTwist } from "./IHelperSegmentTwist";

/**
 * Read a limb segment's two twist channels from posed bones, radians, and the
 * twist its bone already carries of its far end's.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/procedural_transforms.py`
 * `_aligned_virtual_quaternions` and `_aligned_twist_channels_from_world`.
 * SOMA-X's start bone holds no share of its far end's twist. Reading a bone
 * that carries one is our adaptation and not SOMA-X's: its turn from its parent
 * splits into a swing and a twist (`readProjectedTwist`), and the swing is the
 * start.
 *
 * @param bones The posed bones by humanoid order.
 * @param segment The segment.
 */
export function readSegmentTwists(
  bones: IAutoMovieResolvedBones,
  segment: IHelperSegmentTwist,
): { inherited: number; local: number; carried: number } {
  let start: IAutoMovieQuaternion = frameOf(bones, segment.start);
  let inherited: number = 0;
  let carried: number = 0;
  if (segment.parent !== null) {
    const turn: IAutoMovieQuaternion = between(
      frameOf(bones, segment.parent),
      start,
    );
    if (segment.carriesEnd) {
      carried = readProjectedTwist(turn);
      start = multiply(start, aboutX(-carried));
    } else inherited = readTwist(turn);
  }
  return {
    inherited,
    local:
      segment.end === null
        ? 0
        : readTwist(between(start, frameOf(bones, segment.end))),
    carried,
  };
}

/** The rotation about X by an angle in radians. */
function aboutX(radians: number): IAutoMovieQuaternion {
  return { x: Math.sin(radians / 2), y: 0, z: 0, w: Math.cos(radians / 2) };
}

/** The turn of nearest hemisphere, `w >= 0`, from one frame to another. */
function between(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const q: IAutoMovieQuaternion = normalize(multiply(inverse(from), to));
  return q.w < 0 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q;
}

function frameOf(
  bones: IAutoMovieResolvedBones,
  bone: IHelperSegmentTwist.IBone,
): IAutoMovieQuaternion {
  const posed: IAutoMovieResolvedBone | undefined = bones[bone.index];
  if (posed === undefined)
    throw new Error("a helper's segmentTwist reads a bone the pose lacks");
  return multiply(posed.worldRotation, bone.align);
}

/**
 * The twist about X that leaves a turn's swing perpendicular to X
 * (Dobrowolski 2015, "Swing-twist decomposition in Clifford algebra",
 * arXiv:1506.05481).
 *
 * It is the roll that pixiv's three-vrm (52e0060, MIT) takes in
 * `packages/three-vrm-node-constraint/src/VRMRollConstraint.ts` `update`: the
 * turn less the shortest arc of its axis.
 */
function readProjectedTwist(turn: IAutoMovieQuaternion): number {
  return 2 * Math.atan2(turn.x, turn.w);
}

/**
 * SOMA-X's twist about X, `soma/geometry/transforms.py`
 * `quaternion_twist_angle_xyzw`: four times the twist half angle of the turn's
 * square root, finite even where the swing is a half turn.
 */
function readTwist(turn: IAutoMovieQuaternion): number {
  return 4 * Math.atan2(turn.x, 1 + turn.w);
}
