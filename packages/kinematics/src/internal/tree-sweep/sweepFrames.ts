import { AutoMovieGeometryRotationVectorOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedRig,
  IAutoMovieRigJoint,
  IAutoMovieRigJointBall,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { ISweptLinks } from "./ISweptLinks";

const { leftJacobianOfTurn, turnOfVector }: typeof AutoMovieGeometryRotationVectorOperations =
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
 * @reference [Pinocchio](https://github.com/stack-of-tasks/pinocchio): forward kinematic sweep and joint Jacobian assembly.
 *
 * @param skip Links that nobody reads, 1 for each, or `null` when all are read. Every
 *   parent of a link that is read has to be read too.
 * @param speeds Whether velocities are wanted. The pose then has all of them.
 * @param derivatives Whether joint Jacobian columns (`turns`, `shifts`) are wanted.
 */
export function sweepFrames(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  pose: IAutoMovieResolvedPose.IBody,
  skip: Uint8Array | null,
  speeds: boolean,
  derivatives: boolean = true,
): ISweptLinks {
  const linkCount: number = rig.links.length;
  const needColumns: boolean = derivatives || speeds;
  const count: number = 6 + rig.coordinates.length;
  const frames: Float64Array = new Float64Array(7 * linkCount);
  const turns: Float64Array = needColumns
    ? new Float64Array(3 * count)
    : new Float64Array(0);
  const shifts: Float64Array = needColumns
    ? new Float64Array(3 * count)
    : new Float64Array(0);
  const velocities: Float64Array | null = speeds
    ? new Float64Array(6 * linkCount)
    : null;
  if (skip !== null) {
    for (let link: number = 0; link < skip.length; ++link) {
      if (!skip[link]) continue;
      frames.fill(Number.NaN, 7 * link, 7 * link + 7);
      if (velocities !== null)
        velocities.fill(Number.NaN, 6 * link, 6 * link + 6);
    }
  }

  const originX: number = pose.root.position.x;
  const originY: number = pose.root.position.y;
  const originZ: number = pose.root.position.z;
  const lay = (
    link: number,
    { position, rotation }: IAutoMovieRigidTransform,
    velocity: IAutoMovieResolvedPose.IBody["velocity"],
  ): void => {
    const fAt: number = 7 * link;
    frames[fAt] = position.x;
    frames[fAt + 1] = position.y;
    frames[fAt + 2] = position.z;
    frames[fAt + 3] = rotation.x;
    frames[fAt + 4] = rotation.y;
    frames[fAt + 5] = rotation.z;
    frames[fAt + 6] = rotation.w;
    if (velocities === null || !velocity) return;
    const { linear, angular } = velocity;
    const vAt: number = 6 * link;
    velocities[vAt] = linear.x;
    velocities[vAt + 1] = linear.y;
    velocities[vAt + 2] = linear.z;
    velocities[vAt + 3] = RADIAN * angular.x;
    velocities[vAt + 4] = RADIAN * angular.y;
    velocities[vAt + 5] = RADIAN * angular.z;
  };
  lay(0, pose.root, pose.velocity);
  if (needColumns) {
    shifts[0] = 1;
    shifts[4] = 1;
    shifts[8] = 1;
    turns[9] = 1;
    turns[13] = 1;
    turns[17] = 1;
  }
  const parted: Set<number> = new Set();
  const partedList =
    pose.parted !== undefined && pose.parted.length > 0 ? pose.parted : null;
  const poseValues: Float64Array = pose.values;
  const poseRates: Float64Array | null = pose.rates;
  const rigJoints = rig.rig.joints!;
  const rigLinks = rig.links;
  const rigCoords = rig.coordinates;

  const turn: Float64Array = new Float64Array(4);
  let matrix: Float64Array | null = null;

  for (let link: number = 1; link < linkCount; ++link) {
    if (skip !== null && skip[link]) continue;
    if (partedList !== null) {
      let off = null;
      for (let p: number = 0; p < partedList.length; ++p) {
        if (partedList[p]!.link === link) {
          off = partedList[p]!;
          break;
        }
      }
      if (off !== null) {
        parted.add(link);
        lay(link, off.frame, off.velocity);
        continue;
      }
    }
    const { parent, joint, first, count: own } = rigLinks[link]!;
    const { frame, motion }: IAutoMovieRigJoint = rigJoints[joint]!;
    const from: number = 7 * parent;
    const pfx: number = frames[from]!;
    const pfy: number = frames[from + 1]!;
    const pfz: number = frames[from + 2]!;
    const pqx: number = frames[from + 3]!;
    const pqy: number = frames[from + 4]!;
    const pqz: number = frames[from + 5]!;
    const pqw: number = frames[from + 6]!;

    const fpx: number = frame.position.x;
    const fpy: number = frame.position.y;
    const fpz: number = frame.position.z;
    let px: number;
    let py: number;
    let pz: number;
    if (fpx === 0 && fpy === 0 && fpz === 0) {
      px = pfx;
      py = pfy;
      pz = pfz;
    } else {
      const tx: number = 2 * (pqy * fpz - pqz * fpy);
      const ty: number = 2 * (pqz * fpx - pqx * fpz);
      const tz: number = 2 * (pqx * fpy - pqy * fpx);
      px = pfx + (fpx + pqw * tx + pqy * tz - pqz * ty);
      py = pfy + (fpy + pqw * ty + pqz * tx - pqx * tz);
      pz = pfz + (fpz + pqw * tz + pqx * ty - pqy * tx);
    }

    const frx: number = frame.rotation.x;
    const fry: number = frame.rotation.y;
    const frz: number = frame.rotation.z;
    const frw: number = frame.rotation.w;
    let qx: number;
    let qy: number;
    let qz: number;
    let qw: number;
    if (frx === 0 && fry === 0 && frz === 0 && frw === 1) {
      qx = pqx;
      qy = pqy;
      qz = pqz;
      qw = pqw;
    } else {
      qx = pqw * frx + frw * pqx + pqy * frz - pqz * fry;
      qy = pqw * fry + frw * pqy + pqz * frx - pqx * frz;
      qz = pqw * frz + frw * pqz + pqx * fry - pqy * frx;
      qw = pqw * frw - pqx * frx - pqy * fry - pqz * frz;
    }

    if (motion.type === "axes") {
      const axes = motion.axes;
      for (let index: number = 0; index < axes.length; ++index) {
        const { motion: kind, direction } = axes[index]!;
        const coordinate: number = first + index;
        const value: number = poseValues[coordinate]!;
        const dx: number = direction.x;
        const dy: number = direction.y;
        const dz: number = direction.z;
        if (kind === "slide") {
          if (needColumns || value !== 0) {
            const tx: number = 2 * (qy * dz - qz * dy);
            const ty: number = 2 * (qz * dx - qx * dz);
            const tz: number = 2 * (qx * dy - qy * dx);
            const hx: number = dx + qw * tx + qy * tz - qz * ty;
            const hy: number = dy + qw * ty + qz * tx - qx * tz;
            const hz: number = dz + qw * tz + qx * ty - qy * tx;
            if (needColumns) {
              const sAt: number = 3 * (6 + coordinate);
              shifts[sAt] = hx;
              shifts[sAt + 1] = hy;
              shifts[sAt + 2] = hz;
            }
            if (value !== 0) {
              px += value * hx;
              py += value * hy;
              pz += value * hz;
            }
          }
        } else {
          if (needColumns) {
            const tx: number = 2 * (qy * dz - qz * dy);
            const ty: number = 2 * (qz * dx - qx * dz);
            const tz: number = 2 * (qx * dy - qy * dx);
            const hx: number = dx + qw * tx + qy * tz - qz * ty;
            const hy: number = dy + qw * ty + qz * tx - qx * tz;
            const hz: number = dz + qw * tz + qx * ty - qy * tx;
            const rx: number = px - originX;
            const ry: number = py - originY;
            const rz: number = pz - originZ;
            const atCol: number = 3 * (6 + coordinate);
            turns[atCol] = hx;
            turns[atCol + 1] = hy;
            turns[atCol + 2] = hz;
            shifts[atCol] = ry * hz - rz * hy;
            shifts[atCol + 1] = rz * hx - rx * hz;
            shifts[atCol + 2] = rx * hy - ry * hx;
          }
          if (value !== 0) {
            const angle: number = RADIAN * value;
            turnOfVector(angle * dx, angle * dy, angle * dz, turn, 0);
            const bx: number = turn[0]!;
            const by: number = turn[1]!;
            const bz: number = turn[2]!;
            const bw: number = turn[3]!;
            const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
            const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
            const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
            const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
            qx = nx;
            qy = ny;
            qz = nz;
            qw = nw;
          }
        }
      }
    } else {
      const { axis, side }: IAutoMovieRigJointBall = motion;
      const ax: number = axis.x;
      const ay: number = axis.y;
      const az: number = axis.z;
      const sx: number = side.x;
      const sy: number = side.y;
      const sz: number = side.z;
      const crx: number = ay * sz - az * sy;
      const cry: number = az * sx - ax * sz;
      const crz: number = ax * sy - ay * sx;
      const bxVal: number = RADIAN * poseValues[first]!;
      const byVal: number = RADIAN * poseValues[first + 1]!;
      const twist: number = RADIAN * poseValues[first + 2]!;
      const swx: number = bxVal * sx + byVal * crx;
      const swy: number = bxVal * sy + byVal * cry;
      const swz: number = bxVal * sz + byVal * crz;
      const hasSwing: boolean = swx !== 0 || swy !== 0 || swz !== 0;
      if (hasSwing) turnOfVector(swx, swy, swz, turn, 0);

      if (needColumns) {
        const rx: number = px - originX;
        const ry: number = py - originY;
        const rz: number = pz - originZ;
        let v0x: number;
        let v0y: number;
        let v0z: number;
        let v1x: number;
        let v1y: number;
        let v1z: number;
        if (hasSwing) {
          if (matrix === null) matrix = new Float64Array(9);
          leftJacobianOfTurn(swx, swy, swz, turn, 0, matrix, 0);
          v0x = matrix[0]! * sx + matrix[1]! * sy + matrix[2]! * sz;
          v0y = matrix[3]! * sx + matrix[4]! * sy + matrix[5]! * sz;
          v0z = matrix[6]! * sx + matrix[7]! * sy + matrix[8]! * sz;
          v1x = matrix[0]! * crx + matrix[1]! * cry + matrix[2]! * crz;
          v1y = matrix[3]! * crx + matrix[4]! * cry + matrix[5]! * crz;
          v1z = matrix[6]! * crx + matrix[7]! * cry + matrix[8]! * crz;
        } else {
          v0x = sx;
          v0y = sy;
          v0z = sz;
          v1x = crx;
          v1y = cry;
          v1z = crz;
        }
        // Swing axis 0
        let tx: number = 2 * (qy * v0z - qz * v0y);
        let ty: number = 2 * (qz * v0x - qx * v0z);
        let tz: number = 2 * (qx * v0y - qy * v0x);
        let hx: number = v0x + qw * tx + qy * tz - qz * ty;
        let hy: number = v0y + qw * ty + qz * tx - qx * tz;
        let hz: number = v0z + qw * tz + qx * ty - qy * tx;
        let atCol: number = 3 * (6 + first);
        turns[atCol] = hx;
        turns[atCol + 1] = hy;
        turns[atCol + 2] = hz;
        shifts[atCol] = ry * hz - rz * hy;
        shifts[atCol + 1] = rz * hx - rx * hz;
        shifts[atCol + 2] = rx * hy - ry * hx;
        // Swing axis 1
        tx = 2 * (qy * v1z - qz * v1y);
        ty = 2 * (qz * v1x - qx * v1z);
        tz = 2 * (qx * v1y - qy * v1x);
        hx = v1x + qw * tx + qy * tz - qz * ty;
        hy = v1y + qw * ty + qz * tx - qx * tz;
        hz = v1z + qw * tz + qx * ty - qy * tx;
        atCol += 3;
        turns[atCol] = hx;
        turns[atCol + 1] = hy;
        turns[atCol + 2] = hz;
        shifts[atCol] = ry * hz - rz * hy;
        shifts[atCol + 1] = rz * hx - rx * hz;
        shifts[atCol + 2] = rx * hy - ry * hx;
      }

      if (hasSwing) {
        const bx: number = turn[0]!;
        const by: number = turn[1]!;
        const bz: number = turn[2]!;
        const bw: number = turn[3]!;
        const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
        const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
        const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
        const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
        qx = nx;
        qy = ny;
        qz = nz;
        qw = nw;
      }

      if (needColumns) {
        const tx: number = 2 * (qy * az - qz * ay);
        const ty: number = 2 * (qz * ax - qx * az);
        const tz: number = 2 * (qx * ay - qy * ax);
        const hx: number = ax + qw * tx + qy * tz - qz * ty;
        const hy: number = ay + qw * ty + qz * tx - qx * tz;
        const hz: number = az + qw * tz + qx * ty - qy * tx;
        const rx: number = px - originX;
        const ry: number = py - originY;
        const rz: number = pz - originZ;
        const atCol: number = 3 * (6 + first + 2);
        turns[atCol] = hx;
        turns[atCol + 1] = hy;
        turns[atCol + 2] = hz;
        shifts[atCol] = ry * hz - rz * hy;
        shifts[atCol + 1] = rz * hx - rx * hz;
        shifts[atCol + 2] = rx * hy - ry * hx;
      }

      if (twist !== 0) {
        turnOfVector(twist * ax, twist * ay, twist * az, turn, 0);
        const bx: number = turn[0]!;
        const by: number = turn[1]!;
        const bz: number = turn[2]!;
        const bw: number = turn[3]!;
        const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
        const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
        const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
        const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
        qx = nx;
        qy = ny;
        qz = nz;
        qw = nw;
      }
    }

    const dst: number = 7 * link;
    frames[dst] = px;
    frames[dst + 1] = py;
    frames[dst + 2] = pz;
    frames[dst + 3] = qx;
    frames[dst + 4] = qy;
    frames[dst + 5] = qz;
    frames[dst + 6] = qw;

    if (velocities === null) continue;
    const behind: number = 6 * parent;
    const at: number = 6 * link;
    const wx: number = velocities[behind + 3]!;
    const wy: number = velocities[behind + 4]!;
    const wz: number = velocities[behind + 5]!;
    const armX: number = px - pfx;
    const armY: number = py - pfy;
    const armZ: number = pz - pfz;
    let vx: number = velocities[behind]! + wy * armZ - wz * armY;
    let vy: number = velocities[behind + 1]! + wz * armX - wx * armZ;
    let vz: number = velocities[behind + 2]! + wx * armY - wy * armX;
    let omx: number = wx;
    let omy: number = wy;
    let omz: number = wz;
    const ox: number = px - originX;
    const oy: number = py - originY;
    const oz: number = pz - originZ;
    for (let index: number = 0; index < own; ++index) {
      const coord: number = first + index;
      const slides: boolean = rigCoords[coord]!.motion === "slide";
      const rate: number = (poseRates?.[coord] ?? 0) * (slides ? 1 : RADIAN);
      if (rate === 0) continue;
      const column: number = 3 * (6 + coord);
      const tx: number = turns[column]!;
      const ty: number = turns[column + 1]!;
      const tz: number = turns[column + 2]!;
      vx += rate * (shifts[column]! + ty * oz - tz * oy);
      vy += rate * (shifts[column + 1]! + tz * ox - tx * oz);
      vz += rate * (shifts[column + 2]! + tx * oy - ty * ox);
      omx += rate * tx;
      omy += rate * ty;
      omz += rate * tz;
    }
    velocities[at] = vx;
    velocities[at + 1] = vy;
    velocities[at + 2] = vz;
    velocities[at + 3] = omx;
    velocities[at + 4] = omy;
    velocities[at + 5] = omz;
  }
  return { frames, turns, shifts, velocities, parted };
}
