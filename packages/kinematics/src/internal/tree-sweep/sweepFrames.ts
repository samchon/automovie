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
const EMPTY_FLOAT64: Float64Array = new Float64Array(0);
const EMPTY_PARTED: ReadonlySet<number> = new Set();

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
 * @param chain Selected links in root-first order, including the root, instead of a skip mask.
 */
export function sweepFrames(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "coordinates">,
  pose: IAutoMovieResolvedPose.IBody,
  skip: Uint8Array | null,
  speeds: boolean,
  derivatives: boolean = true,
  chain?: readonly number[],
): ISweptLinks {
  const linkCount: number = rig.links.length;
  const needColumns: boolean = derivatives;
  const directSpeeds: boolean = speeds && !derivatives;
  const count: number = 6 + rig.coordinates.length;
  const frames: Float64Array = new Float64Array(7 * linkCount);
  const turns: Float64Array = needColumns
    ? new Float64Array(3 * count)
    : EMPTY_FLOAT64;
  const shifts: Float64Array = needColumns
    ? new Float64Array(3 * count)
    : EMPTY_FLOAT64;
  const velocities: Float64Array | null = speeds
    ? new Float64Array(6 * linkCount)
    : null;
  if (skip !== null || chain !== undefined) {
    frames.fill(Number.NaN);
    if (velocities !== null) velocities.fill(Number.NaN);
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
    if (velocities === null) return;
    const vAt: number = 6 * link;
    if (!velocity) {
      velocities[vAt] = 0;
      velocities[vAt + 1] = 0;
      velocities[vAt + 2] = 0;
      velocities[vAt + 3] = 0;
      velocities[vAt + 4] = 0;
      velocities[vAt + 5] = 0;
      return;
    }
    const { linear, angular } = velocity;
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
  const partedList =
    pose.parted !== undefined && pose.parted.length > 0 ? pose.parted : null;
  let parted: Set<number> | null = null;
  const poseValues: Float64Array = pose.values;
  const poseRates: Float64Array | null = pose.rates;
  const rigJoints = rig.rig.joints!;
  const rigLinks = rig.links;
  const rigCoords = rig.coordinates;

  let matrix: Float64Array | undefined;
  let slideCols: Float64Array | null = null;

  const end = chain?.length ?? linkCount;
  for (let ordinal: number = 1; ordinal < end; ++ordinal) {
    const link = chain === undefined ? ordinal : chain[ordinal]!;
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
        (parted ??= new Set()).add(link);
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
    // The current link's orientation slots are private until we write its
    // final quaternion below. Reuse them for each successive local turn.
    const dst: number = 7 * link;
    const turnAt: number = dst + 3;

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

    let vx: number = 0;
    let vy: number = 0;
    let vz: number = 0;
    let omx: number = 0;
    let omy: number = 0;
    let omz: number = 0;
    let ox: number = 0;
    let oy: number = 0;
    let oz: number = 0;
    let hasSlide: boolean = false;
    let slideCount: number = 0;
    if (directSpeeds) {
      if (motion.type === "axes") {
        const axes = motion.axes;
        for (let index: number = 0; index < axes.length; ++index) {
          if (axes[index]!.motion === "slide") {
            hasSlide = true;
            break;
          }
        }
      }
      if (!hasSlide) {
        const behind: number = 6 * parent;
        omx = velocities![behind + 3]!;
        omy = velocities![behind + 4]!;
        omz = velocities![behind + 5]!;
        const armX: number = px - pfx;
        const armY: number = py - pfy;
        const armZ: number = pz - pfz;
        vx = velocities![behind]! + omy * armZ - omz * armY;
        vy = velocities![behind + 1]! + omz * armX - omx * armZ;
        vz = velocities![behind + 2]! + omx * armY - omy * armX;
        ox = px - originX;
        oy = py - originY;
        oz = pz - originZ;
      }
    }

    if (motion.type === "axes") {
      const axes = motion.axes;
      if (hasSlide && (slideCols === null || slideCols.length < 7 * axes.length))
        slideCols = new Float64Array(7 * axes.length);
      for (let index: number = 0; index < axes.length; ++index) {
        const { motion: kind, direction } = axes[index]!;
        const coordinate: number = first + index;
        const value: number = poseValues[coordinate]!;
        const dx: number = direction.x;
        const dy: number = direction.y;
        const dz: number = direction.z;
        if (kind === "slide") {
          const slideRate: number =
            directSpeeds && poseRates !== null ? (poseRates[coordinate] ?? 0) : 0;
          if (needColumns || value !== 0 || slideRate !== 0) {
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
            } else if (slideRate !== 0) {
              const sAt: number = 7 * slideCount++;
              slideCols![sAt] = slideRate;
              slideCols![sAt + 1] = 0;
              slideCols![sAt + 2] = 0;
              slideCols![sAt + 3] = 0;
              slideCols![sAt + 4] = hx;
              slideCols![sAt + 5] = hy;
              slideCols![sAt + 6] = hz;
            }
            if (value !== 0) {
              px += value * hx;
              py += value * hy;
              pz += value * hz;
            }
          }
        } else {
          const turnRate: number =
            directSpeeds && poseRates !== null ? (poseRates[coordinate] ?? 0) * RADIAN : 0;
          if (needColumns || turnRate !== 0) {
            const tx: number = 2 * (qy * dz - qz * dy);
            const ty: number = 2 * (qz * dx - qx * dz);
            const tz: number = 2 * (qx * dy - qy * dx);
            const hx: number = dx + qw * tx + qy * tz - qz * ty;
            const hy: number = dy + qw * ty + qz * tx - qx * tz;
            const hz: number = dz + qw * tz + qx * ty - qy * tx;
            if (needColumns) {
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
            } else if (hasSlide) {
              const rx: number = px - originX;
              const ry: number = py - originY;
              const rz: number = pz - originZ;
              const sAt: number = 7 * slideCount++;
              slideCols![sAt] = turnRate;
              slideCols![sAt + 1] = hx;
              slideCols![sAt + 2] = hy;
              slideCols![sAt + 3] = hz;
              slideCols![sAt + 4] = ry * hz - rz * hy;
              slideCols![sAt + 5] = rz * hx - rx * hz;
              slideCols![sAt + 6] = rx * hy - ry * hx;
            } else {
              // Preserve exact IEEE-754 column rounding: shifts + turns x o.
              vx += turnRate * (oy * hz - oz * hy + hy * oz - hz * oy);
              vy += turnRate * (oz * hx - ox * hz + hz * ox - hx * oz);
              vz += turnRate * (ox * hy - oy * hx + hx * oy - hy * ox);
              omx += turnRate * hx;
              omy += turnRate * hy;
              omz += turnRate * hz;
            }
          }
          if (value !== 0) {
            const angle: number = RADIAN * value;
            turnOfVector(angle * dx, angle * dy, angle * dz, frames, turnAt);
            const bx: number = frames[turnAt]!;
            const by: number = frames[turnAt + 1]!;
            const bz: number = frames[turnAt + 2]!;
            const bw: number = frames[turnAt + 3]!;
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
      if (hasSlide) {
        const behind: number = 6 * parent;
        omx = velocities![behind + 3]!;
        omy = velocities![behind + 4]!;
        omz = velocities![behind + 5]!;
        const armX: number = px - pfx;
        const armY: number = py - pfy;
        const armZ: number = pz - pfz;
        vx = velocities![behind]! + omy * armZ - omz * armY;
        vy = velocities![behind + 1]! + omz * armX - omx * armZ;
        vz = velocities![behind + 2]! + omx * armY - omy * armX;
        ox = px - originX;
        oy = py - originY;
        oz = pz - originZ;
        for (let s: number = 0; s < slideCount; ++s) {
          const sAt: number = 7 * s;
          const rate: number = slideCols![sAt]!;
          const tx: number = slideCols![sAt + 1]!;
          const ty: number = slideCols![sAt + 2]!;
          const tz: number = slideCols![sAt + 3]!;
          vx += rate * (slideCols![sAt + 4]! + ty * oz - tz * oy);
          vy += rate * (slideCols![sAt + 5]! + tz * ox - tx * oz);
          vz += rate * (slideCols![sAt + 6]! + tx * oy - ty * ox);
          omx += rate * tx;
          omy += rate * ty;
          omz += rate * tz;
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
      if (hasSwing) turnOfVector(swx, swy, swz, frames, turnAt);

      const br0: number =
        directSpeeds && poseRates !== null ? (poseRates[first] ?? 0) * RADIAN : 0;
      const br1: number =
        directSpeeds && poseRates !== null ? (poseRates[first + 1] ?? 0) * RADIAN : 0;
      const br2: number =
        directSpeeds && poseRates !== null ? (poseRates[first + 2] ?? 0) * RADIAN : 0;

      if (needColumns || br0 !== 0 || br1 !== 0) {
        let v0x: number = sx;
        let v0y: number = sy;
        let v0z: number = sz;
        let v1x: number = crx;
        let v1y: number = cry;
        let v1z: number = crz;
        if (hasSwing) {
          matrix ??= new Float64Array(9);
          leftJacobianOfTurn(swx, swy, swz, frames, turnAt, matrix, 0);
          if (needColumns || br0 !== 0) {
            v0x = matrix[0]! * sx + matrix[1]! * sy + matrix[2]! * sz;
            v0y = matrix[3]! * sx + matrix[4]! * sy + matrix[5]! * sz;
            v0z = matrix[6]! * sx + matrix[7]! * sy + matrix[8]! * sz;
          }
          if (needColumns || br1 !== 0) {
            v1x = matrix[0]! * crx + matrix[1]! * cry + matrix[2]! * crz;
            v1y = matrix[3]! * crx + matrix[4]! * cry + matrix[5]! * crz;
            v1z = matrix[6]! * crx + matrix[7]! * cry + matrix[8]! * crz;
          }
        }
        if (needColumns) {
          const rx: number = px - originX;
          const ry: number = py - originY;
          const rz: number = pz - originZ;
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
        } else {
          if (br0 !== 0) {
            const tx: number = 2 * (qy * v0z - qz * v0y);
            const ty: number = 2 * (qz * v0x - qx * v0z);
            const tz: number = 2 * (qx * v0y - qy * v0x);
            const hx: number = v0x + qw * tx + qy * tz - qz * ty;
            const hy: number = v0y + qw * ty + qz * tx - qx * tz;
            const hz: number = v0z + qw * tz + qx * ty - qy * tx;
            vx += br0 * (oy * hz - oz * hy + hy * oz - hz * oy);
            vy += br0 * (oz * hx - ox * hz + hz * ox - hx * oz);
            vz += br0 * (ox * hy - oy * hx + hx * oy - hy * ox);
            omx += br0 * hx;
            omy += br0 * hy;
            omz += br0 * hz;
          }
          if (br1 !== 0) {
            const tx: number = 2 * (qy * v1z - qz * v1y);
            const ty: number = 2 * (qz * v1x - qx * v1z);
            const tz: number = 2 * (qx * v1y - qy * v1x);
            const hx: number = v1x + qw * tx + qy * tz - qz * ty;
            const hy: number = v1y + qw * ty + qz * tx - qx * tz;
            const hz: number = v1z + qw * tz + qx * ty - qy * tx;
            vx += br1 * (oy * hz - oz * hy + hy * oz - hz * oy);
            vy += br1 * (oz * hx - ox * hz + hz * ox - hx * oz);
            vz += br1 * (ox * hy - oy * hx + hx * oy - hy * ox);
            omx += br1 * hx;
            omy += br1 * hy;
            omz += br1 * hz;
          }
        }
      }

      if (hasSwing) {
        const bx: number = frames[turnAt]!;
        const by: number = frames[turnAt + 1]!;
        const bz: number = frames[turnAt + 2]!;
        const bw: number = frames[turnAt + 3]!;
        const nx: number = qw * bx + bw * qx + qy * bz - qz * by;
        const ny: number = qw * by + bw * qy + qz * bx - qx * bz;
        const nz: number = qw * bz + bw * qz + qx * by - qy * bx;
        const nw: number = qw * bw - qx * bx - qy * by - qz * bz;
        qx = nx;
        qy = ny;
        qz = nz;
        qw = nw;
      }

      if (needColumns || br2 !== 0) {
        const tx: number = 2 * (qy * az - qz * ay);
        const ty: number = 2 * (qz * ax - qx * az);
        const tz: number = 2 * (qx * ay - qy * ax);
        const hx: number = ax + qw * tx + qy * tz - qz * ty;
        const hy: number = ay + qw * ty + qz * tx - qx * tz;
        const hz: number = az + qw * tz + qx * ty - qy * tx;
        if (needColumns) {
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
        } else {
          vx += br2 * (oy * hz - oz * hy + hy * oz - hz * oy);
          vy += br2 * (oz * hx - ox * hz + hz * ox - hx * oz);
          vz += br2 * (ox * hy - oy * hx + hx * oy - hy * ox);
          omx += br2 * hx;
          omy += br2 * hy;
          omz += br2 * hz;
        }
      }

      if (twist !== 0) {
        turnOfVector(twist * ax, twist * ay, twist * az, frames, turnAt);
        const bx: number = frames[turnAt]!;
        const by: number = frames[turnAt + 1]!;
        const bz: number = frames[turnAt + 2]!;
        const bw: number = frames[turnAt + 3]!;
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

    frames[dst] = px;
    frames[dst + 1] = py;
    frames[dst + 2] = pz;
    frames[dst + 3] = qx;
    frames[dst + 4] = qy;
    frames[dst + 5] = qz;
    frames[dst + 6] = qw;

    if (velocities === null) continue;
    const at: number = 6 * link;
    if (directSpeeds) {
      velocities[at] = vx;
      velocities[at + 1] = vy;
      velocities[at + 2] = vz;
      velocities[at + 3] = omx;
      velocities[at + 4] = omy;
      velocities[at + 5] = omz;
      continue;
    }
    const behind: number = 6 * parent;
    const wx: number = velocities[behind + 3]!;
    const wy: number = velocities[behind + 4]!;
    const wz: number = velocities[behind + 5]!;
    const armX: number = px - pfx;
    const armY: number = py - pfy;
    const armZ: number = pz - pfz;
    vx = velocities[behind]! + wy * armZ - wz * armY;
    vy = velocities[behind + 1]! + wz * armX - wx * armZ;
    vz = velocities[behind + 2]! + wx * armY - wy * armX;
    omx = wx;
    omy = wy;
    omz = wz;
    ox = px - originX;
    oy = py - originY;
    oz = pz - originZ;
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
  return { frames, turns, shifts, velocities, parted: parted ?? EMPTY_PARTED };
}
