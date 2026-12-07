import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { advanceXpbdOrientation } from "./advanceXpbdOrientation";
import { prepareDeriveXpbdVelocity } from "./prepareDeriveXpbdVelocity";

/** Prepare prediction before the substep's position passes. */
export function preparePredictXpbdBody(
  gravity: IAutoMovieVector3,
  h: number,
  derive: (body: AutoMovieEngineXpbdBody) => void = prepareDeriveXpbdVelocity(
    h,
  ),
): (body: AutoMovieEngineXpbdBody) => void {
  const half: number = 0.5 * h;
  const gx: number = gravity.x;
  const gy: number = gravity.y;
  const gz: number = gravity.z;
  return (body) => {
    const c: IAutoMovieVector3 = body.center;
    const o: IAutoMovieQuaternion = body.orientation;
    body.previousCenter = { x: c.x, y: c.y, z: c.z };
    body.previousOrientation = { x: o.x, y: o.y, z: o.z, w: o.w };
    if (!body.dynamic) {
      if (body.next !== undefined) {
        body.place(body.next.position, body.next.rotation);
        body.next = undefined;
      }
      derive(body);
      return;
    }
    const m: number = body.mass();
    const gs: number = body.gravityScale;
    let ax: number = gx * gs;
    let ay: number = gy * gs;
    let az: number = gz * gs;
    if (m > 0) {
      const invM: number = 1 / m;
      ax += body.force.x * invM;
      ay += body.force.y * invM;
      az += body.force.z * invM;
    }
    const vx: number = body.velocity.x + ax * h;
    const vy: number = body.velocity.y + ay * h;
    const vz: number = body.velocity.z + az * h;
    body.velocity = { x: vx, y: vy, z: vz };

    const spin: IAutoMovieVector3 = body.angularVelocity;
    const sx: number = spin.x;
    const sy: number = spin.y;
    const sz: number = spin.z;
    const wi: IAutoMovieVector3 = body.worldInertia(spin);
    const dw: IAutoMovieVector3 = body.inverseInertia({
      x: body.torque.x - (sy * wi.z - sz * wi.y),
      y: body.torque.y - (sz * wi.x - sx * wi.z),
      z: body.torque.z - (sx * wi.y - sy * wi.x),
    });
    const awx: number = sx + dw.x * h;
    const awy: number = sy + dw.y * h;
    const awz: number = sz + dw.z * h;
    body.angularVelocity = { x: awx, y: awy, z: awz };

    body.center = {
      x: c.x + vx * h,
      y: c.y + vy * h,
      z: c.z + vz * h,
    };
    body.orientation = advanceXpbdOrientation(o, {
      x: awx * half,
      y: awy * half,
      z: awz * half,
    });
  };
}
