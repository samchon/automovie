import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { ARROW_SPEED_EPSILON } from "./ARROW_SPEED_EPSILON";

/**
 * Prepare a twist-free O(1) tangent-orientation reader aligning local `+Y`
 * (nock-to-point shaft axis) with the live ballistic velocity vector.
 *
 * Because constant-gravity velocity `v(t) = v0 + g t` remains inside the plane
 * spanned by `v0` and `g`, the flight-plane normal `side = normalize(v0 × g)`
 * is invariant for the entire flight. Any initial roll encoded by `roll` about
 * `v0` is captured once as `(cosPhi, sinPhi)` and applied in O(1) at each read.
 *
 * @param velocity Initial launch velocity, world m/s (nonzero).
 * @param gravity Constant gravity vector, world m/s².
 * @param roll Optional initial arrow rotation whose local `+X` fixes roll.
 * @returns An O(1) reader mapping any live velocity vector to a unit quaternion.
 */
export function prepareArrowTangentBasis(
  velocity: IAutoMovieVector3,
  gravity: IAutoMovieVector3,
  roll?: IAutoMovieQuaternion,
): (v: IAutoMovieVector3) => IAutoMovieQuaternion {
  const u0: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(velocity);
  const planeNormal: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    velocity,
    gravity,
  );
  const side: IAutoMovieVector3 =
    AutoMovieEngineVector3.length(planeNormal) > ARROW_SPEED_EPSILON
      ? AutoMovieEngineVector3.normalize(planeNormal)
      : AutoMovieEngineVector3.normalize(
          AutoMovieEngineVector3.cross(
            Math.abs(u0.x) < 0.9
              ? { x: 1, y: 0, z: 0 }
              : { x: 0, y: 0, z: 1 },
            u0,
          ),
        );
  const z0: IAutoMovieVector3 = AutoMovieEngineVector3.cross(side, u0);

  let cosPhi: number = 1;
  let sinPhi: number = 0;
  if (roll !== undefined) {
    const rollX: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      roll,
      { x: 1, y: 0, z: 0 },
    );
    const projX: number = AutoMovieEngineVector3.dot(rollX, side);
    const projZ: number = AutoMovieEngineVector3.dot(rollX, z0);
    const len: number = Math.hypot(projX, projZ);
    if (len > ARROW_SPEED_EPSILON) {
      cosPhi = projX / len;
      sinPhi = projZ / len;
    }
  }

  const fallback: IAutoMovieQuaternion = AutoMovieEngineMath.quaternionFromBasis(
    {
      x: side.x * cosPhi + z0.x * sinPhi,
      y: side.y * cosPhi + z0.y * sinPhi,
      z: side.z * cosPhi + z0.z * sinPhi,
    },
    u0,
    {
      x: -side.x * sinPhi + z0.x * cosPhi,
      y: -side.y * sinPhi + z0.y * cosPhi,
      z: -side.z * sinPhi + z0.z * cosPhi,
    },
  );

  return (v: IAutoMovieVector3): IAutoMovieQuaternion => {
    const speed: number = AutoMovieEngineVector3.length(v);
    if (speed <= ARROW_SPEED_EPSILON) return fallback;
    const inv: number = 1 / speed;
    const yAxis: IAutoMovieVector3 = {
      x: v.x * inv,
      y: v.y * inv,
      z: v.z * inv,
    };
    const zAxis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(side, yAxis);
    const rx: IAutoMovieVector3 = {
      x: side.x * cosPhi + zAxis.x * sinPhi,
      y: side.y * cosPhi + zAxis.y * sinPhi,
      z: side.z * cosPhi + zAxis.z * sinPhi,
    };
    const rz: IAutoMovieVector3 = {
      x: -side.x * sinPhi + zAxis.x * cosPhi,
      y: -side.y * sinPhi + zAxis.y * cosPhi,
      z: -side.z * sinPhi + zAxis.z * cosPhi,
    };
    return AutoMovieEngineMath.quaternionFromBasis(rx, yAxis, rz);
  };
}
