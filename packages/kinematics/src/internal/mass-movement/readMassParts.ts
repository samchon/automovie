import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";

const RAD2DEG: number = AutoMovieGeometryRotationOperations.RAD2DEG;

/**
 * Read the centres and axes of the parts of a mass with their rates at one second.
 *
 * Hoists `placing.now(body)` lookups once per distinct body in first-use order and writes
 * directly into flat output arrays using inline quaternion products and basis rotations
 * with exact IEEE-754 operation order and zero per-part object allocations.
 *
 * @param placing Bodies that were prepared with their speeds.
 * @param spare Storage from a retired step. Every component is written before success.
 */
export function readMassParts(
  parts: readonly IMassPart[],
  placing: IBodyPlacing,
  spare?: IMassReading,
): IAutoMovieStagingResult<IMassReading> {
  const count: number = parts.length;
  const reading = spare && spare.values.length === 12 * count
    ? spare
    : { values: new Float64Array(12 * count), rates: new Float64Array(12 * count) };
  const { values, rates } = reading;
  let sweptByBody: Map<number, AutoMovieKinematicsTreeSweep.ISweep> | undefined;
  let lastBody: number = -1;
  let lastSweep: AutoMovieKinematicsTreeSweep.ISweep | undefined;

  for (let index: number = 0; index < count; ++index) {
    const partSpec: IMassPart = parts[index]!;
    const body: number = partSpec.body;
    let sweep: AutoMovieKinematicsTreeSweep.ISweep | undefined;
    if (body === lastBody && lastSweep !== undefined) {
      sweep = lastSweep;
    } else {
      sweep = sweptByBody?.get(body);
      if (sweep === undefined) {
        const placed: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> =
          placing.now(body);
        if (!placed.success) return placed;
        sweep = placed.value;
        if (lastSweep !== undefined) {
          sweptByBody ??= new Map([[lastBody, lastSweep]]);
          sweptByBody.set(body, sweep);
        }
      }
      lastBody = body;
      lastSweep = sweep;
    }

    const link: number = partSpec.link;
    const { at } = partSpec;
    const frames: Float64Array = sweep.frames;
    const velocities: Float64Array = sweep.velocities!;
    const fOff: number = 7 * link;
    const vOff: number = 6 * link;
    const outOff: number = 12 * index;

    const fx: number = frames[fOff]!;
    const fy: number = frames[fOff + 1]!;
    const fz: number = frames[fOff + 2]!;
    const fqx: number = frames[fOff + 3]!;
    const fqy: number = frames[fOff + 4]!;
    const fqz: number = frames[fOff + 5]!;
    const fqw: number = frames[fOff + 6]!;

    const vx: number = velocities[vOff]!;
    const vy: number = velocities[vOff + 1]!;
    const vz: number = velocities[vOff + 2]!;
    const tx: number = velocities[vOff + 3]! / RAD2DEG;
    const ty: number = velocities[vOff + 4]! / RAD2DEG;
    const tz: number = velocities[vOff + 5]! / RAD2DEG;

    const apx: number = at.position.x;
    const apy: number = at.position.y;
    const apz: number = at.position.z;
    const rtx: number = 2 * (fqy * apz - fqz * apy);
    const rty: number = 2 * (fqz * apx - fqx * apz);
    const rtz: number = 2 * (fqx * apy - fqy * apx);
    const px: number = fx + (apx + fqw * rtx + (fqy * rtz - fqz * rty));
    const py: number = fy + (apy + fqw * rty + (fqz * rtx - fqx * rtz));
    const pz: number = fz + (apz + fqw * rtz + (fqx * rty - fqy * rtx));
    const armX: number = px - fx;
    const armY: number = py - fy;
    const armZ: number = pz - fz;

    values[outOff] = px;
    values[outOff + 1] = py;
    values[outOff + 2] = pz;
    rates[outOff] = vx + (ty * armZ - tz * armY);
    rates[outOff + 1] = vy + (tz * armX - tx * armZ);
    rates[outOff + 2] = vz + (tx * armY - ty * armX);

    const arx: number = at.rotation.x;
    const ary: number = at.rotation.y;
    const arz: number = at.rotation.z;
    const arw: number = at.rotation.w;
    let pqx: number = fqw * arx + fqx * arw + fqy * arz - fqz * ary;
    let pqy: number = fqw * ary - fqx * arz + fqy * arw + fqz * arx;
    let pqz: number = fqw * arz + fqx * ary - fqy * arx + fqz * arw;
    let pqw: number = fqw * arw - fqx * arx - fqy * ary - fqz * arz;
    const squared: number = pqx * pqx + pqy * pqy + pqz * pqz + pqw * pqw;
    if (squared >= 1e-200 && squared <= 1e200) {
      const invNorm: number = 1 / Math.sqrt(squared);
      pqx *= invNorm;
      pqy *= invNorm;
      pqz *= invNorm;
      pqw *= invNorm;
    } else {
      const normalized = AutoMovieGeometryQuaternion.normalize({ x: pqx, y: pqy, z: pqz, w: pqw });
      pqx = normalized.x;
      pqy = normalized.y;
      pqz = normalized.z;
      pqw = normalized.w;
    }

    const twoX: number = 2 * pqx;
    const twoY: number = 2 * pqy;
    const twoZ: number = 2 * pqz;

    // Exact IEEE-754 equivalent of readRotatedVectorScalars(partRot, AXIS_X/Y/Z):
    const xdx: number = 1 + (pqy * -twoY - pqz * twoZ);
    const xdy: number = pqw * twoZ + (0 - pqx * -twoY);
    const xdz: number = pqw * -twoY + (pqx * twoZ - 0);
    values[outOff + 3] = xdx;
    values[outOff + 4] = xdy;
    values[outOff + 5] = xdz;
    rates[outOff + 3] = ty * xdz - tz * xdy;
    rates[outOff + 4] = tz * xdx - tx * xdz;
    rates[outOff + 5] = tx * xdy - ty * xdx;

    const ydx: number = pqw * -twoZ + (pqy * twoX - 0);
    const ydy: number = 1 + (pqz * -twoZ - pqx * twoX);
    const ydz: number = pqw * twoX + (0 - pqy * -twoZ);
    values[outOff + 6] = ydx;
    values[outOff + 7] = ydy;
    values[outOff + 8] = ydz;
    rates[outOff + 6] = ty * ydz - tz * ydy;
    rates[outOff + 7] = tz * ydx - tx * ydz;
    rates[outOff + 8] = tx * ydy - ty * ydx;

    const zdx: number = pqw * twoY + (0 - pqz * -twoX);
    const zdy: number = pqw * -twoX + (pqz * twoY - 0);
    const zdz: number = 1 + (pqx * -twoX - pqy * twoY);
    values[outOff + 9] = zdx;
    values[outOff + 10] = zdy;
    values[outOff + 11] = zdz;
    rates[outOff + 9] = ty * zdz - tz * zdy;
    rates[outOff + 10] = tz * zdx - tx * zdz;
    rates[outOff + 11] = tx * zdy - ty * zdx;
  }
  return { success: true, value: reading };
}
