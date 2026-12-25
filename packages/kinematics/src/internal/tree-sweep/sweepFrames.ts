import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISweptLinks } from "./ISweptLinks";

const { leftJacobian, multiplyTurns, turnOfVector, turnVector }: typeof AutoMovieGeometryRotationVectorOperations =
  AutoMovieGeometryRotationVectorOperations;
const RADIAN: number = Math.PI / 180;

/**
 * Place the links of a body from the root outward, with the column of each freedom.
 *
 * A column is read before its own axis moves, so it holds at every value. The point at
 * which columns are measured is the root's origin, so a body far from the origin of the
 * world keeps the digits of its own size.
 *
 * A ball turns its child by `exp(s) exp(t a)` with the swing vector `s` and the twist
 * `t` about its axis `a`. The columns of the swing are those of the left Jacobian of
 * `s`, which holds at every swing. At half a turn the three columns lose one
 * direction, because the twist has no meaning there.
 *
 * A link that came off is placed as the root is, by its own frame. What hangs on it
 * follows it by the same joints.
 *
 * @reference Pinocchio b4a22836a550cc3f76d9706bcc15d42ee7c9835e (BSD-2-Clause),
 * `include/pinocchio/src/algorithm/kinematics.hxx`, `ForwardKinematicFirstStep`, and
 * `jacobian.hxx`, `JointJacobiansForwardStep`: one pass from parent to child, and one
 * column for each freedom that all links share. Its classes for each kind of joint are
 * replaced by axes in order and a ball in its own swing and twist.
 *
 * @param skip Links that nobody reads, 1 for each, or `null` when all are read. Every
 *   parent of a link that is read has to be read too.
 * @param speeds Whether velocities are wanted. The pose then has all of them.
 */
export function sweepFrames(
  rig: IAutoMovieResolvedRig,
  pose: IAutoMovieResolvedPose.IBody,
  skip: Uint8Array | null,
  speeds: boolean,
): ISweptLinks {
  const count: number = 6 + rig.coordinates.length;
  const frames: Float64Array = new Float64Array(7 * rig.links.length);
  const turns: Float64Array = new Float64Array(3 * count);
  const shifts: Float64Array = new Float64Array(3 * count);
  const velocities: Float64Array | null = speeds
    ? new Float64Array(6 * rig.links.length)
    : null;
  if (skip) skip.forEach((skipped: number, link: number): void => {
    if (!skipped) return;
    frames.fill(Number.NaN, 7 * link, 7 * link + 7);
    velocities?.fill(Number.NaN, 6 * link, 6 * link + 6);
  });

  const origin: IAutoMovieVector3 = pose.root.position;
  const lay = (
    link: number,
    { position, rotation }: IAutoMovieRigidTransform,
    velocity: IAutoMovieResolvedPose.IBody["velocity"],
  ): void => {
    const { x, y, z, w } = rotation;
    frames.set([position.x, position.y, position.z, x, y, z, w], 7 * link);
    if (!velocities || !velocity) return;
    const { linear, angular } = velocity;
    velocities.set(
      [
        linear.x,
        linear.y,
        linear.z,
        RADIAN * angular.x,
        RADIAN * angular.y,
        RADIAN * angular.z,
      ],
      6 * link,
    );
  };
  lay(0, pose.root, pose.velocity);
  for (let axis: number = 0; axis < 3; ++axis) {
    shifts[4 * axis] = 1;
    turns[9 + 4 * axis] = 1;
  }
  const parted: Set<number> = new Set();

  const attitude: Float64Array = new Float64Array(4);
  const turn: Float64Array = new Float64Array(4);
  const place: Float64Array = new Float64Array(3);
  const held: Float64Array = new Float64Array(3);
  const matrix: Float64Array = new Float64Array(9);
  // The column of a turn about the unit direction in `held` at the joint's present place.
  const writeTurn = (freedom: number): void => {
    const [x, y, z] = [
      place[0]! - origin.x,
      place[1]! - origin.y,
      place[2]! - origin.z,
    ];
    const [a, b, c] = [held[0]!, held[1]!, held[2]!];
    const at: number = 3 * freedom;
    turns[at] = a;
    turns[at + 1] = b;
    turns[at + 2] = c;
    shifts[at] = y * c - z * b;
    shifts[at + 1] = z * a - x * c;
    shifts[at + 2] = x * b - y * a;
  };

  for (let link: number = 1; link < rig.links.length; ++link) {
    if (skip?.[link]) continue;
    const off = pose.parted?.find((one) => one.link === link);
    if (off) {
      parted.add(link);
      lay(link, off.frame, off.velocity);
      continue;
    }
    const { parent, joint, first, count: own } = rig.links[link]!;
    const { frame, motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
    const from: number = 7 * parent;
    turnVector(
      frames,
      from + 3,
      frame.position.x,
      frame.position.y,
      frame.position.z,
      place,
      0,
    );
    for (let axis: number = 0; axis < 3; ++axis)
      place[axis] = place[axis]! + frames[from +
      axis]!;
    turn[0] = frame.rotation.x;
    turn[1] = frame.rotation.y;
    turn[2] = frame.rotation.z;
    turn[3] = frame.rotation.w;
    multiplyTurns(frames, from + 3, turn, 0, attitude, 0);

    if (motion.type === "axes")
      motion.axes.forEach((
        { motion: kind, direction },
        index: number,
      ): void => {
        const coordinate: number = first + index;
        const value: number = pose.values[coordinate]!;
        turnVector(attitude, 0, direction.x, direction.y, direction.z, held, 0);
        if (kind === "slide") {
          shifts.set(held, 3 * (6 + coordinate));
          for (let axis: number = 0; axis < 3; ++axis)
            place[axis] = place[axis]! + value * held[axis]!;
          return;
        }
        writeTurn(6 + coordinate);
        turnOfVector(RADIAN * value * direction.x, RADIAN * value * direction.y, RADIAN * value * direction.z, turn, 0);
        multiplyTurns(attitude, 0, turn, 0, attitude, 0);
      });
    else {
      const { axis, side }: IAutoMovieRigJointBall = motion;
      const across: IAutoMovieVector3 = {
        x: axis.y * side.z - axis.z * side.y,
        y: axis.z * side.x - axis.x * side.z,
        z: axis.x * side.y - axis.y * side.x,
      };
      const [x, y, twist] = [
        RADIAN * pose.values[first]!,
        RADIAN * pose.values[first + 1]!,
        RADIAN * pose.values[first + 2]!,
      ];
      const swing: IAutoMovieVector3 = {
        x: x * side.x + y * across.x,
        y: x * side.y + y * across.y,
        z: x * side.z + y * across.z,
      };
      leftJacobian(swing.x, swing.y, swing.z, matrix, 0);
      [side, across].forEach((
        direction: IAutoMovieVector3,
        index: number,
      ): void => {
        turnVector(
          attitude, 0,
          matrix[0]! * direction.x + matrix[1]! * direction.y + matrix[2]! * direction.z,
          matrix[3]! * direction.x + matrix[4]! * direction.y + matrix[5]! * direction.z,
          matrix[6]! * direction.x + matrix[7]! * direction.y + matrix[8]! * direction.z,
          held, 0,
        );
        writeTurn(6 + first + index);
      });
      turnOfVector(swing.x, swing.y, swing.z, turn, 0);
      multiplyTurns(attitude, 0, turn, 0, attitude, 0);
      turnVector(attitude, 0, axis.x, axis.y, axis.z, held, 0);
      writeTurn(6 + first + 2);
      turnOfVector(twist * axis.x, twist * axis.y, twist * axis.z, turn, 0);
      multiplyTurns(attitude, 0, turn, 0, attitude, 0);
    }
    frames.set(place, 7 * link);
    frames.set(attitude, 7 * link + 3);

    if (!velocities) continue;
    const [behind, at] = [6 * parent, 6 * link];
    const [wx, wy, wz] = [
      velocities[behind + 3]!,
      velocities[behind + 4]!,
      velocities[behind + 5]!,
    ];
    const [ax, ay, az] = [
      place[0]! - frames[from]!,
      place[1]! - frames[from + 1]!,
      place[2]! - frames[from + 2]!,
    ];
    velocities[at] = velocities[behind]! + wy * az - wz * ay;
    velocities[at + 1] = velocities[behind + 1]! + wz * ax - wx * az;
    velocities[at + 2] = velocities[behind + 2]! + wx * ay - wy * ax;
    velocities[at + 3] = wx;
    velocities[at + 4] = wy;
    velocities[at + 5] = wz;
    const [ox, oy, oz] = [
      place[0]! - origin.x,
      place[1]! - origin.y,
      place[2]! - origin.z,
    ];
    for (let index: number = 0; index < own; ++index) {
      const column: number = 3 * (6 + first + index);
      const slides: boolean = rig.coordinates[first +
        index]!.motion ===
        "slide";
      const rate: number = pose.rates![first + index]! * (slides ? 1 : RADIAN);
      const [tx, ty, tz] = [
        turns[column]!,
        turns[column + 1]!,
        turns[column + 2]!,
      ];
      velocities[at] =
        velocities[at]! + rate * (shifts[column]! + ty * oz -
        tz * oy);
      velocities[at +
        1] =
        velocities[at +
        1]! + rate * (shifts[column +
        1]! + tz * ox -
        tx * oz);
      velocities[at +
        2] =
        velocities[at +
        2]! + rate * (shifts[column +
        2]! + tx * oy -
        ty * ox);
      velocities[at + 3] = velocities[at + 3]! + rate * tx;
      velocities[at + 4] = velocities[at + 4]! + rate * ty;
      velocities[at + 5] = velocities[at + 5]! + rate * tz;
    }
  }
  return { frames, turns, shifts, velocities, parted };
}
