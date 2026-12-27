import type {
  IAutoMovieRigJoint,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { writeSineCosine } from "../binary64/binary64Operations";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import type { INumberedRig } from "./INumberedRig";

/**
 * Place a run of links after their parents, seven numbers for each: its origin and the unit
 * quaternion of its turn.
 *
 * The axes of a joint act one after the other. A ball turns by its twist and then by its swing,
 * each as a rotation vector. The parent of the first link of the run has to be placed already,
 * and so has the root when the run begins with it. A turn of no angle still multiplies, which keeps
 * the sign of every zero, but takes no sine.
 *
 * @param values Value of each coordinate of the rig, degrees and metres.
 * @param frames What is written, seven numbers for each link of the rig.
 * @param from First link of the run.
 * @param to Last link of the run.
 * @param lifts Way that each link is moved in the frame of its parent beside its joint, three
 *   numbers for each, or `null` for none.
 * @param held Links whose place is given and not calculated.
 */
export function placeLinks(
  { rig, links }: Pick<INumberedRig, "rig" | "links">,
  values: ArrayLike<number>,
  frames: Float64Array,
  from: number,
  to: number,
  lifts: Float64Array | null = null,
  held: ReadonlyMap<string, IAutoMovieRigidTransform> | null = null,
): void {
  const joints = rig.joints!;
  for (let link: number = from; link <= to; ++link) {
    const { id, parent, joint, first } = links[link]!;
    const dst: number = 7 * link;
    const given: IAutoMovieRigidTransform | undefined =
      held !== null ? held.get(id) : undefined;
    if (given !== undefined) {
      const { position, rotation } = given;
      frames[dst] = position.x;
      frames[dst + 1] = position.y;
      frames[dst + 2] = position.z;
      frames[dst + 3] = rotation.x;
      frames[dst + 4] = rotation.y;
      frames[dst + 5] = rotation.z;
      frames[dst + 6] = rotation.w;
      continue;
    }
    if (parent < 0) continue;
    const { frame, motion }: IAutoMovieRigJoint = joints[joint]!;
    const base: number = 7 * parent;
    const pqx: number = frames[base + 3]!;
    const pqy: number = frames[base + 4]!;
    const pqz: number = frames[base + 5]!;
    const pqw: number = frames[base + 6]!;

    const ox: number =
      frame.position.x + (lifts !== null ? (lifts[3 * link] ?? 0) : 0);
    const oy: number =
      frame.position.y + (lifts !== null ? (lifts[3 * link + 1] ?? 0) : 0);
    const oz: number =
      frame.position.z + (lifts !== null ? (lifts[3 * link + 2] ?? 0) : 0);
    const t0x: number = 2 * (pqy * oz - pqz * oy);
    const t0y: number = 2 * (pqz * ox - pqx * oz);
    const t0z: number = 2 * (pqx * oy - pqy * ox);
    let px: number = frames[base]! + (ox + pqw * t0x + pqy * t0z - pqz * t0y);
    let py: number =
      frames[base + 1]! + (oy + pqw * t0y + pqz * t0x - pqx * t0z);
    let pz: number =
      frames[base + 2]! + (oz + pqw * t0z + pqx * t0y - pqy * t0x);

    const frx: number = frame.rotation.x;
    const fry: number = frame.rotation.y;
    const frz: number = frame.rotation.z;
    const frw: number = frame.rotation.w;
    let ax: number = pqw * frx + frw * pqx + pqy * frz - pqz * fry;
    let ay: number = pqw * fry + frw * pqy + pqz * frx - pqx * frz;
    let az: number = pqw * frz + frw * pqz + pqx * fry - pqy * frx;
    let aw: number = pqw * frw - pqx * frx - pqy * fry - pqz * frz;

    if (motion.type === "axes") {
      const axes = motion.axes;
      for (let index: number = 0; index < axes.length; ++index) {
        const axis = axes[index]!;
        const value: number = values[first + index]!;
        const dir = axis.direction;
        if (axis.motion === "turn") {
          const angleRad: number = DEG2RAD * value;
          const vx: number = angleRad * dir.x;
          const vy: number = angleRad * dir.y;
          const vz: number = angleRad * dir.z;
          const len: number = Math.sqrt(vx * vx + vy * vy + vz * vz);
          if (len > 0) writeSineCosine(len / 2, HALF_TURN, 0);
          const factor: number = len > 0 ? HALF_TURN[0]! / len : 0.5;
          const bx: number = factor * vx;
          const by: number = factor * vy;
          const bz: number = factor * vz;
          const bw: number = len > 0 ? HALF_TURN[1]! : 1;
          const nx: number = aw * bx + bw * ax + ay * bz - az * by;
          const ny: number = aw * by + bw * ay + az * bx - ax * bz;
          const nz: number = aw * bz + bw * az + ax * by - ay * bx;
          const nw: number = aw * bw - ax * bx - ay * by - az * bz;
          ax = nx;
          ay = ny;
          az = nz;
          aw = nw;
        } else {
          const vx: number = value * dir.x;
          const vy: number = value * dir.y;
          const vz: number = value * dir.z;
          const tx: number = 2 * (ay * vz - az * vy);
          const ty: number = 2 * (az * vx - ax * vz);
          const tz: number = 2 * (ax * vy - ay * vx);
          px += vx + aw * tx + ay * tz - az * ty;
          py += vy + aw * ty + az * tx - ax * tz;
          pz += vz + aw * tz + ax * ty - ay * tx;
        }
      }
    } else {
      const { axis, side } = motion;
      const sx: number = values[first]!;
      const sy: number = values[first + 1]!;
      const angle1: number = DEG2RAD;
      const v1x: number =
        angle1 * (sx * side.x + sy * (axis.y * side.z - axis.z * side.y));
      const v1y: number =
        angle1 * (sx * side.y + sy * (axis.z * side.x - axis.x * side.z));
      const v1z: number =
        angle1 * (sx * side.z + sy * (axis.x * side.y - axis.y * side.x));
      const len1: number = Math.sqrt(v1x * v1x + v1y * v1y + v1z * v1z);
      if (len1 > 0) writeSineCosine(len1 / 2, HALF_TURN, 0);
      const factor1: number = len1 > 0 ? HALF_TURN[0]! / len1 : 0.5;
      const b1x: number = factor1 * v1x;
      const b1y: number = factor1 * v1y;
      const b1z: number = factor1 * v1z;
      const b1w: number = len1 > 0 ? HALF_TURN[1]! : 1;
      const n1x: number = aw * b1x + b1w * ax + ay * b1z - az * b1y;
      const n1y: number = aw * b1y + b1w * ay + az * b1x - ax * b1z;
      const n1z: number = aw * b1z + b1w * az + ax * b1y - ay * b1x;
      const n1w: number = aw * b1w - ax * b1x - ay * b1y - az * b1z;
      ax = n1x;
      ay = n1y;
      az = n1z;
      aw = n1w;

      const angle2: number = DEG2RAD * values[first + 2]!;
      const v2x: number = angle2 * axis.x;
      const v2y: number = angle2 * axis.y;
      const v2z: number = angle2 * axis.z;
      const len2: number = Math.sqrt(v2x * v2x + v2y * v2y + v2z * v2z);
      if (len2 > 0) writeSineCosine(len2 / 2, HALF_TURN, 0);
      const factor2: number = len2 > 0 ? HALF_TURN[0]! / len2 : 0.5;
      const b2x: number = factor2 * v2x;
      const b2y: number = factor2 * v2y;
      const b2z: number = factor2 * v2z;
      const b2w: number = len2 > 0 ? HALF_TURN[1]! : 1;
      const n2x: number = aw * b2x + b2w * ax + ay * b2z - az * b2y;
      const n2y: number = aw * b2y + b2w * ay + az * b2x - ax * b2z;
      const n2z: number = aw * b2z + b2w * az + ax * b2y - ay * b2x;
      const n2w: number = aw * b2w - ax * b2x - ay * b2y - az * b2z;
      ax = n2x;
      ay = n2y;
      az = n2z;
      aw = n2w;
    }

    frames[dst] = px;
    frames[dst + 1] = py;
    frames[dst + 2] = pz;
    frames[dst + 3] = ax;
    frames[dst + 4] = ay;
    frames[dst + 5] = az;
    frames[dst + 6] = aw;
  }
}

/** Holds the sine and cosine of one half angle from their writing until the turn is made. */
const HALF_TURN: Float64Array = new Float64Array(2);
