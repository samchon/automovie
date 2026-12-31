import type {
  IAutoMovieQuaternion,
  IAutoMovieRigCoordinate,
  IAutoMovieRigJoint,
  IAutoMovieSkinTwist,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64 } from "../binary64/binary64Operations";
import {
  inverse,
  multiply,
  normalize,
  prepareAxisAngle,
} from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import type { INumberedRig } from "./INumberedRig";
import type { IRigTwist } from "./IRigTwist";
import { linkTurn } from "./linkTurn";
import { twistAbout } from "./twistAbout";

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
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the twist read from two
 * aligned links
 * @param rest Frames of the links at rest, as `placeLinks` writes them.
 * @param numberOf The reader of the names of this rig.
 * @returns `null` when the rig lacks a coordinate or a link that it names, or when the follower is
 *   no axis of a joint.
 */
export function prepareRigTwist(
  { rig, links, coordinates }: INumberedRig,
  rest: ArrayLike<number>,
  { follower, segment, parent, end, fraction, carriesEnd }: IAutoMovieSkinTwist,
  numberOf: (name: IAutoMovieRigCoordinate) => number,
): IRigTwist | null {
  const number: number = numberOf(follower);
  if (number < 0) return null;
  const { link } = coordinates[number]!;
  if (link < 0) return null;
  const { first, joint, parent: carrier } = links[link]!;
  const { frame, motion }: IAutoMovieRigJoint = rig.joints![joint]!;
  if (motion.type !== "axes") return null;
  const axis: IAutoMovieVector3 = motion.axes[number - first]!.direction;
  const about = prepareAxisAngle(axis);
  const still: IAutoMovieQuaternion = multiply(
    linkTurn(rest, carrier),
    frame.rotation,
  );
  const reader = (
    id: string,
  ): ((
    frames: ArrayLike<number>,
  ) => IAutoMovieQuaternion) | null => {
    const found: number = links.findIndex((one) => one.id === id);
    if (found < 0) return null;
    const atRest: IAutoMovieQuaternion = linkTurn(rest, found);
    const align: IAutoMovieQuaternion = multiply(
      inverse(atRest),
      still,
    );
    return (frames) => {
      const current: IAutoMovieQuaternion = linkTurn(frames, found);
      return sameQuaternion(current, atRest) ? still : multiply(current, align);
    };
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
      const baseTurn: IAutoMovieQuaternion | null = base ? base(frames) : null;
      const tipTurn: IAutoMovieQuaternion | null = tip ? tip(frames) : null;
      // When every observed link remains at its exact rest rotation, the aligned twist is exactly zero.
      if (
        start === still &&
        (baseTurn === null || baseTurn === still) &&
        (tipTurn === null || tipTurn === still)
      )
        return 0;
      let [inherited, carried]: [number, number] = [0, 0];
      if (baseTurn !== null) {
        const twist: number = twistAbout(axis, between(baseTurn, start));
        if (carriesEnd) {
          carried = twist;
          if (carried !== 0) start = multiply(start, about(-carried * RAD2DEG));
        } else inherited = twist;
      }
      const local: number = tipTurn !== null ? rootTwist(axis, between(start, tipTurn)) : 0;
      const result: number = (inherited * (fraction - 1) + local * fraction - carried) * RAD2DEG;
      return result === 0 ? 0 : result;
    },
  };
}

function sameQuaternion(
  a: IAutoMovieQuaternion,
  b: IAutoMovieQuaternion,
): boolean {
  return a.x === b.x && a.y === b.y && a.z === b.z && a.w === b.w;
}

/**
 * The turn from one frame to another in the nearer hemisphere.
 *
 * At half a turn the greatest component is taken as positive, Z before Y before X where two are
 * equal. Else the rounding of two equal frames could flip the whole twist there.
 */
function between(
  from: IAutoMovieQuaternion,
  to: IAutoMovieQuaternion,
): IAutoMovieQuaternion {
  if (from === to || sameQuaternion(from, to))
    return { x: 0, y: 0, z: 0, w: 1 };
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
 * The twist of SOMA-X, `soma/geometry/transforms.py` `quaternion_twist_angle_xyzw`: four times
 * the half twist of the square root of the turn, which is finite also where the swing is half a
 * turn.
 *
 * @reference [SOMA-X](https://github.com/NVlabs/SOMA-X): the twist angle
 */
function rootTwist(
  axis: IAutoMovieVector3,
  turn: IAutoMovieQuaternion,
): number {
  return 4 * atan2Binary64(AutoMovieGeometryVector3.dot(axis, turn), 1 + turn.w);
}
