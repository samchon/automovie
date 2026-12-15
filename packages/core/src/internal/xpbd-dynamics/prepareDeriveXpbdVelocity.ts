import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { powBinary64 } from "../binary64/binary64Operations";
import { inverse as inverseQuaternion } from "../rotation/quaternion/inverse";
import { multiply as multiplyQuaternion } from "../rotation/quaternion/multiply";

const EXTREME_LOW: number = powBinary64(2, -511);
const EXTREME_HIGH: number = powBinary64(2, 511);

/** Prepare velocity recovery from the corrected poses. */
export function prepareDeriveXpbdVelocity(
  h: number,
): (body: AutoMovieCoreXpbdBody) => void {
  const perSecond: number = 1 / h;
  return (body) => {
    body.velocity = {
      x: (body.center.x - body.previousCenter.x) * perSecond,
      y: (body.center.y - body.previousCenter.y) * perSecond,
      z: (body.center.z - body.previousCenter.z) * perSecond,
    };
    const a: IAutoMovieQuaternion = body.orientation;
    const p: IAutoMovieQuaternion = body.previousOrientation;
    const px: number = -p.x;
    const py: number = -p.y;
    const pz: number = -p.z;
    const pw: number = p.w;
    const largest: number = Math.max(
      Math.abs(px),
      Math.abs(py),
      Math.abs(pz),
      Math.abs(pw),
    );
    let dqx: number;
    let dqy: number;
    let dqz: number;
    let dqw: number;
    if (largest >= EXTREME_LOW && largest <= EXTREME_HIGH) {
      const inv: number = 1 / Math.sqrt(px * px + py * py + pz * pz + pw * pw);
      const bx: number = px * inv;
      const by: number = py * inv;
      const bz: number = pz * inv;
      const bw: number = pw * inv;
      const ax: number = a.x;
      const ay: number = a.y;
      const az: number = a.z;
      const aw: number = a.w;
      dqx = aw * bx + ax * bw + ay * bz - az * by;
      dqy = aw * by - ax * bz + ay * bw + az * bx;
      dqz = aw * bz + ax * by - ay * bx + az * bw;
      dqw = aw * bw - ax * bx - ay * by - az * bz;
    } else {
      const dq: IAutoMovieQuaternion = multiplyQuaternion(
        a,
        inverseQuaternion(p),
      );
      dqx = dq.x;
      dqy = dq.y;
      dqz = dq.z;
      dqw = dq.w;
    }
    const sign: number = dqw < 0 ? -1 : 1;
    body.angularVelocity = {
      x: (2 * sign * dqx) / h,
      y: (2 * sign * dqy) / h,
      z: (2 * sign * dqz) / h,
    };
  };
}
