import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 as V } from "../../math/algebra/AutoMovieGeometryVector3";
import { atan2Binary64 } from "../binary64/binary64Operations";
import { inverse, multiply, prepareAxisAngle, rotateVector } from "../rotation/quaternion";
import { prepareSplitSwingTwist } from "../rotation/prepareSplitSwingTwist";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { solve3 } from "../vectors/tuple3/solve3";
import type { INumberedRig } from "./INumberedRig";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { listRigFollowers } from "./listRigFollowers";
import { nearTurn } from "./nearTurn";
import { readAxisTurns } from "./readAxisTurns";

/**
 * Read the values of the joint that leads to a link off the places of the link and its parent.
 *
 * It is the way back of `placeLinks`. An axis that follows others is left out, since they tell its
 * value. Turns are read about up to three axes and slides along up to three, which need not be
 * square to each other. What the joint cannot make is left out, as the nearest place would. A
 * turn and the twist of a ball are read in their range where a round more or less brings them there.
 *
 * @param link Number of the link. The root has no joint and gives nothing.
 * @param frames What `placeLinks` wrote.
 * @returns Number and value of each coordinate that was read.
 */
export function readJointValues(
  rig: INumberedRig,
  link: number,
  frames: ArrayLike<number>,
): readonly (readonly [coordinate: number, value: number])[] {
  const { parent, joint, first } = rig.links[link]!;
  if (parent < 0 || first < 0) return [];
  const { frame, motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
  const from: IAutoMovieQuaternion = multiply(linkTurn(frames, parent), frame.rotation);
  const turn: IAutoMovieQuaternion = multiply(inverse(from), linkTurn(frames, link));
  if (motion.type === "ball") {
    const { axis, side, twist: free } = motion;
    const { swing, twist } = prepareSplitSwingTwist(axis)(turn);
    const bent: IAutoMovieVector3 = turnVectorOf(swing);
    return [
      [first, V.dot(bent, side)],
      [first + 1, V.dot(bent, V.cross(axis, side))],
      [first + 2, nearTurn(free, V.dot(turnVectorOf(twist), axis))],
    ];
  }
  const followers: ReadonlySet<number> = new Set(listRigFollowers(rig, new Set()));
  const free = motion.axes.flatMap((axis, index) =>
    followers.has(first + index) ? [] : [{ axis, number: first + index }],
  );
  const turns = free.filter(({ axis }) => axis.motion === "turn").slice(0, 3);
  const angles: readonly number[] = readAxisTurns(turns.map(({ axis }) => axis), turn);
  const slides = free.filter(({ axis }) => axis.motion === "slide").slice(0, 3);
  if (slides.length === 0) return turns.map(({ number }, index) => [number, angles[index]!]);

  // A slide goes along its direction as the turns before it have turned it.
  const start: IAutoMovieVector3 = V.add(
    linkPlace(frames, parent),
    rotateVector(linkTurn(frames, parent), frame.position),
  );
  const way: IAutoMovieVector3 = rotateVector(inverse(from), V.subtract(linkPlace(frames, link), start));
  const ways: readonly AutoMovieVector3Tuple[] = slides.map(({ axis }) => {
    const before: IAutoMovieQuaternion = turns.reduce<IAutoMovieQuaternion>(
      (sum, one, index) => isBefore(motion.axes, one.axis, axis)
        ? multiply(sum, prepareAxisAngle(one.axis.direction)(angles[index]!))
        : sum,
      { x: 0, y: 0, z: 0, w: 1 },
    );
    return tupleOf(rotateVector(before, axis.direction));
  });
  return [
    ...turns.map(({ number }, index) => [number, angles[index]!] as const),
    ...slides.map(({ number, axis }, index) =>
      [number, waysOf(ways, tupleOf(way))?.[index] ?? axis.rest] as const),
  ];
}

function isBefore(
  axes: readonly IAutoMovieRigAxis[],
  one: IAutoMovieRigAxis,
  other: IAutoMovieRigAxis,
): boolean {
  return axes.indexOf(one) < axes.indexOf(other);
}

/** Lengths along up to three directions that sum to a way, or `null` for two along one line. */
function waysOf(
  directions: readonly AutoMovieVector3Tuple[],
  way: AutoMovieVector3Tuple,
): readonly number[] | null {
  const [a, b, c] = directions;
  if (!b) return [a![0] * way[0] + a![1] * way[1] + a![2] * way[2]];
  return solve3(
    a!,
    b,
    c ?? [a![1] * b[2] - a![2] * b[1], a![2] * b[0] - a![0] * b[2], a![0] * b[1] - a![1] * b[0]],
    way,
  );
}

function tupleOf({ x, y, z }: IAutoMovieVector3): AutoMovieVector3Tuple {
  return [x, y, z];
}

/** A turn as its axis times its angle, degrees, by the shorter way. */
function turnVectorOf({ x, y, z, w }: IAutoMovieQuaternion): IAutoMovieVector3 {
  const sign: number = w < 0 ? -1 : 1;
  const length: number = Math.hypot(x, y, z);
  const factor: number = length === 0
    ? 0
    : (sign * 2 * atan2Binary64(length, sign * w) * RAD2DEG) / length;
  return { x: factor * x, y: factor * y, z: factor * z };
}
