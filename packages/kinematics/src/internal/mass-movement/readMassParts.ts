import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import type { IBodyPlacing } from "./IBodyPlacing";
import type { IMassPart } from "./IMassPart";
import type { IMassReading } from "./IMassReading";

const AXIS_X: Vector = { x: 1, y: 0, z: 0 };
const AXIS_Y: Vector = { x: 0, y: 1, z: 0 };
const AXIS_Z: Vector = { x: 0, y: 0, z: 1 };

/**
 * Read the centres and axes of the parts of a mass with their rates at one second.
 *
 * Hoists `placing.now(body)` lookups once per distinct body in first-use order and writes
 * directly into flat output arrays without per-part subarrays, closures, or tuple allocations,
 * preserving exact IEEE-754 arithmetic and first-failure order.
 *
 * @param placing Bodies that were prepared with their speeds.
 */
export function readMassParts(
  parts: readonly IMassPart[],
  placing: IBodyPlacing,
): IAutoMovieStagingResult<IMassReading> {
  const count: number = parts.length;
  const values: Float64Array = new Float64Array(12 * count);
  const rates: Float64Array = new Float64Array(12 * count);
  const sweptByBody: Map<number, AutoMovieKinematicsTreeSweep.ISweep> =
    new Map();
  let lastBody: number = -1;
  let lastSweep: AutoMovieKinematicsTreeSweep.ISweep | undefined;
  const frameRot: { x: number; y: number; z: number; w: number } = {
    x: 0,
    y: 0,
    z: 0,
    w: 1,
  };
  const rotOut: { x: number; y: number; z: number } = { x: 0, y: 0, z: 0 };

  for (let index: number = 0; index < count; ++index) {
    const partSpec: IMassPart = parts[index]!;
    const body: number = partSpec.body;
    let sweep: AutoMovieKinematicsTreeSweep.ISweep | undefined;
    if (body === lastBody && lastSweep !== undefined) {
      sweep = lastSweep;
    } else {
      sweep = sweptByBody.get(body);
      if (sweep === undefined) {
        const placed: IAutoMovieStagingResult<AutoMovieKinematicsTreeSweep.ISweep> =
          placing.now(body);
        if (!placed.success) return placed;
        sweep = placed.value;
        sweptByBody.set(body, sweep);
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
    frameRot.x = frames[fOff + 3]!;
    frameRot.y = frames[fOff + 4]!;
    frameRot.z = frames[fOff + 5]!;
    frameRot.w = frames[fOff + 6]!;

    const vx: number = velocities[vOff]!;
    const vy: number = velocities[vOff + 1]!;
    const vz: number = velocities[vOff + 2]!;
    const tx: number = velocities[vOff + 3]! / Rotation.RAD2DEG;
    const ty: number = velocities[vOff + 4]! / Rotation.RAD2DEG;
    const tz: number = velocities[vOff + 5]! / Rotation.RAD2DEG;

    Q.rotateVectorInto(frameRot, at.position, rotOut);
    const px: number = fx + rotOut.x;
    const py: number = fy + rotOut.y;
    const pz: number = fz + rotOut.z;
    const armX: number = px - fx;
    const armY: number = py - fy;
    const armZ: number = pz - fz;

    values[outOff] = px;
    values[outOff + 1] = py;
    values[outOff + 2] = pz;
    rates[outOff] = vx + (ty * armZ - tz * armY);
    rates[outOff + 1] = vy + (tz * armX - tx * armZ);
    rates[outOff + 2] = vz + (tx * armY - ty * armX);

    const partRot: IAutoMovieQuaternion = Q.normalize(
      Q.multiply(frameRot, at.rotation),
    );

    Q.rotateVectorInto(partRot, AXIS_X, rotOut);
    const xdx: number = rotOut.x;
    const xdy: number = rotOut.y;
    const xdz: number = rotOut.z;
    values[outOff + 3] = xdx;
    values[outOff + 4] = xdy;
    values[outOff + 5] = xdz;
    rates[outOff + 3] = ty * xdz - tz * xdy;
    rates[outOff + 4] = tz * xdx - tx * xdz;
    rates[outOff + 5] = tx * xdy - ty * xdx;

    Q.rotateVectorInto(partRot, AXIS_Y, rotOut);
    const ydx: number = rotOut.x;
    const ydy: number = rotOut.y;
    const ydz: number = rotOut.z;
    values[outOff + 6] = ydx;
    values[outOff + 7] = ydy;
    values[outOff + 8] = ydz;
    rates[outOff + 6] = ty * ydz - tz * ydy;
    rates[outOff + 7] = tz * ydx - tx * ydz;
    rates[outOff + 8] = tx * ydy - ty * ydx;

    Q.rotateVectorInto(partRot, AXIS_Z, rotOut);
    const zdx: number = rotOut.x;
    const zdy: number = rotOut.y;
    const zdz: number = rotOut.z;
    values[outOff + 9] = zdx;
    values[outOff + 10] = zdy;
    values[outOff + 11] = zdz;
    rates[outOff + 9] = ty * zdz - tz * zdy;
    rates[outOff + 10] = tz * zdx - tx * zdz;
    rates[outOff + 11] = tx * zdy - ty * zdx;
  }
  return { success: true, value: { values, rates } };
}
