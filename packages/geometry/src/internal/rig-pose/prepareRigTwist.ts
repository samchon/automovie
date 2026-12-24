import type {
  IAutoMovieQuaternion,
  IAutoMovieRigJoint,
  IAutoMovieSkinTwist,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64 } from "../binary64/binary64Operations";
import { inverse, multiply, normalize, prepareAxisAngle } from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import type { INumberedRig } from "./INumberedRig";
import type { IRigTwist } from "./IRigTwist";
import { findRigNumber } from "./findRigNumber";
import { linkTurn } from "./linkTurn";

/**
 * Prepare the turn that spreads the twist of a segment.
 *
 * Every link is read in the frame that the joint of the follower has at rest, so a link that has
 * not moved reads no turn, whatever its own axes are.
 *
 * Source: NVIDIA SOMA-X (01ab5b5, Apache-2.0), `soma/procedural_transforms.py`
 * `_aligned_virtual_quaternions` and `_aligned_twist_channels_from_world`. A segment that already
 * turns with its far end is our addition: its turn from its parent splits into a swing and a
 * twist, and the swing is where the segment starts. The twist that a segment gives back to its
 * parent is the same projected twist, also ours. SOMA-X reads twice the half twist of the square
 * root of the turn, which falls short of the roll as the swing grows.
 *
 * @param rest Frames of the links at rest, as `placeLinks` writes them.
 * @returns `null` when the rig lacks a coordinate or a link that it names, or when the follower is
 *   no axis of a joint.
 */
export function prepareRigTwist(
  { rig, links, coordinates }: INumberedRig,
  rest: ArrayLike<number>,
  { follower, segment, parent, end, fraction, carriesEnd }: IAutoMovieSkinTwist,
): IRigTwist | null {
  const number: number = findRigNumber(coordinates, follower);
  if (number < 0) return null;
  const { link } = coordinates[number]!;
  if (link < 0) return null;
  const { first, joint, parent: carrier } = links[link]!;
  const { frame, motion }: IAutoMovieRigJoint = rig.joints![joint]!;
  if (motion.type !== "axes") return null;
  const axis: IAutoMovieVector3 = motion.axes[number - first]!.direction;
  const about = prepareAxisAngle(axis);
  const still: IAutoMovieQuaternion = multiply(linkTurn(rest, carrier), frame.rotation);
  const reader = (id: string): ((frames: ArrayLike<number>) => IAutoMovieQuaternion) | null => {
    const found: number = links.findIndex((one) => one.id === id);
    if (found < 0) return null;
    const align: IAutoMovieQuaternion = multiply(inverse(linkTurn(rest, found)), still);
    return (frames) => multiply(linkTurn(frames, found), align);
  };
  const own = reader(segment);
  const base = parent === null ? null : reader(parent);
  const tip = end === null ? null : reader(end);
  if (own === null) return null;
  return {
    follower: number,
    link,
    read: (frames): number => {
      let start: IAutoMovieQuaternion = own(frames);
      let [inherited, carried]: [number, number] = [0, 0];
      if (base) {
        const twist: number = projectedTwist(axis, between(base(frames), start));
        if (carriesEnd) {
          carried = twist;
          start = multiply(start, about(-carried * RAD2DEG));
        } else inherited = twist;
      }
      const local: number = tip ? rootTwist(axis, between(start, tip(frames))) : 0;
      return (inherited * (fraction - 1) + local * fraction - carried) * RAD2DEG;
    },
  };
}

/**
 * The turn from one frame to another in the nearer hemisphere.
 *
 * At half a turn the greatest component is taken as positive, Z before Y before X where two are
 * equal. Else the rounding of two equal frames could flip the whole twist there.
 */
function between(from: IAutoMovieQuaternion, to: IAutoMovieQuaternion): IAutoMovieQuaternion {
  const q: IAutoMovieQuaternion = normalize(multiply(inverse(from), to));
  let sign: number = q.w;
  // Three products of quaternions have four terms for each component, each with its rounding.
  if (Math.abs(sign) <= 12 * Number.EPSILON) {
    sign = Math.abs(q.x) > Math.abs(q.y) ? q.x : q.y;
    if (Math.abs(q.z) >= Math.abs(sign)) sign = q.z;
  }
  return sign < 0 ? { x: -q.x, y: -q.y, z: -q.z, w: -q.w } : q;
}

/**
 * The twist that leaves a swing square to the axis (Dobrowolski 2015, "Swing-twist decomposition
 * in Clifford algebra", arXiv:1506.05481).
 *
 * It is the roll that pixiv's three-vrm (52e0060, MIT) takes in
 * `packages/three-vrm-node-constraint/src/VRMRollConstraint.ts` `update`: the turn less the
 * shortest arc of its axis.
 */
function projectedTwist(axis: IAutoMovieVector3, turn: IAutoMovieQuaternion): number {
  return 2 * atan2Binary64(V.dot(axis, turn), turn.w);
}

/**
 * The twist of SOMA-X, `soma/geometry/transforms.py` `quaternion_twist_angle_xyzw`: four times
 * the half twist of the square root of the turn, which is finite also where the swing is half a
 * turn.
 */
function rootTwist(axis: IAutoMovieVector3, turn: IAutoMovieQuaternion): number {
  return 4 * atan2Binary64(V.dot(axis, turn), 1 + turn.w);
}
