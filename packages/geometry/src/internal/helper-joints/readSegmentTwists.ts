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
 * The twist a segment gives back to its parent is the same projected twist,
 * also our adaptation. SOMA-X reads half the twist of the turn's square root
 * twice, which falls short of the roll as the swing grows. A raised limb then
 * keeps the rest at its root, and the skin there turns against its parent's.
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
    } else inherited = readProjectedTwist(turn);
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

/**
 * Use the nearer hemisphere. At a half turn, take the positive dominant
 * axis as readBasisQuaternion does, including its Z, Y, X tie order.
 * Otherwise roundoff in two aligned frames and their relative rotation
 * can flip a helper's whole roll at the endpoint of an arm raise.
 */
function between(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  const q: IAutoMovieQuaternion = normalize(multiply(inverse(from), to));
  let sign = q.w;
  // Each of the three Hamilton products has four terms per component.
  // Reserve four binary64 epsilons per product for the unit-frame tie.
  if (Math.abs(sign) <= 12 * Number.EPSILON) {
    sign = Math.abs(q.x) > Math.abs(q.y) ? q.x : q.y;
    if (Math.abs(q.z) >= Math.abs(sign)) sign = q.z;
  }
  return sign < 0 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q;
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
