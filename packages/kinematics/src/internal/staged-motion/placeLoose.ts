import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedLoose,
} from "@automovie/interface";

import { locateLooseStep } from "./locateLooseStep";

/**
 * Place the points of a stored block in the world at one second. Between two steps each
 * follows the cubic Hermite curve through both places and both speeds directly, without
 * rebuilding monomial coefficients per point.
 *
 * In the axes of a link that moves with `v` and turns with `w`, a point with the arm `r`
 * and the own speed `u` has the speed `v + w x r + u`.
 *
 * @param frames The frames of the links of the body, for a block in the axes of a link.
 * @param velocities The velocities of these links, or `null` when no speed is asked for.
 */
export function placeLoose(
  block: IAutoMovieStagedLoose,
  second: number,
  side: AutoMovieCompilerSide,
  frames: Float64Array,
  velocities: Float64Array | null,
): { readonly places: Float32Array; readonly speeds: Float32Array | null } {
  const { interval, step, points, link, places: srcPlaces, speeds: srcSpeeds } = block;
  const at: number = locateLooseStep(block, second, side);
  const seconds: number = second - (interval.start + at * step);
  const places: Float32Array = new Float32Array(3 * points);
  const speeds: Float32Array | null = velocities &&
    new Float32Array(3 * points);

  const stepPoints: number = 3 * points;
  const baseFrom: number = at * stepPoints;
  const baseTo: number = baseFrom + stepPoints;
  const hasNext: boolean = baseTo < srcPlaces.length && step > 0;

  let h00: number = 1;
  let h10: number = 0;
  let h01: number = 0;
  let h11: number = 0;
  let dh00: number = 0;
  let dh10: number = 0;
  let dh01: number = 0;
  let dh11: number = 0;
  if (hasNext) {
    const u: number = seconds / step;
    const u2: number = u * u;
    const u3: number = u2 * u;
    h00 = 2 * u3 - 3 * u2 + 1;
    h10 = (u3 - 2 * u2 + u) * step;
    h01 = -2 * u3 + 3 * u2;
    h11 = (u3 - u2) * step;
    if (speeds !== null) {
      const invStep: number = 1 / step;
      dh00 = (6 * u2 - 6 * u) * invStep;
      dh10 = 3 * u2 - 4 * u + 1;
      dh01 = (-6 * u2 + 6 * u) * invStep;
      dh11 = 3 * u2 - 2 * u;
    }
  }

  const hasLink: boolean = link >= 0;
  const fOff: number = 7 * link;
  const fx: number = hasLink ? frames[fOff]! : 0;
  const fy: number = hasLink ? frames[fOff + 1]! : 0;
  const fz: number = hasLink ? frames[fOff + 2]! : 0;
  const qx: number = hasLink ? frames[fOff + 3]! : 0;
  const qy: number = hasLink ? frames[fOff + 4]! : 0;
  const qz: number = hasLink ? frames[fOff + 5]! : 0;
  const qw: number = hasLink ? frames[fOff + 6]! : 1;
  const vOff: number = 6 * link;
  const vx: number = hasLink && velocities ? velocities[vOff]! : 0;
  const vy: number = hasLink && velocities ? velocities[vOff + 1]! : 0;
  const vz: number = hasLink && velocities ? velocities[vOff + 2]! : 0;
  const wx: number = hasLink && velocities
    ? AutoMovieGeometryQuaternion.DEG2RAD * velocities[vOff + 3]!
    : 0;
  const wy: number = hasLink && velocities
    ? AutoMovieGeometryQuaternion.DEG2RAD * velocities[vOff + 4]!
    : 0;
  const wz: number = hasLink && velocities
    ? AutoMovieGeometryQuaternion.DEG2RAD * velocities[vOff + 5]!
    : 0;

  for (let point: number = 0; point < points; ++point) {
    const out: number = 3 * point;
    const from: number = baseFrom + out;
    let px: number;
    let py: number;
    let pz: number;
    let sx: number = 0;
    let sy: number = 0;
    let sz: number = 0;
    if (hasNext) {
      const to: number = baseTo + out;
      const p0x: number = srcPlaces[from]!;
      const p0y: number = srcPlaces[from + 1]!;
      const p0z: number = srcPlaces[from + 2]!;
      const v0x: number = srcSpeeds[from]!;
      const v0y: number = srcSpeeds[from + 1]!;
      const v0z: number = srcSpeeds[from + 2]!;
      const p1x: number = srcPlaces[to]!;
      const p1y: number = srcPlaces[to + 1]!;
      const p1z: number = srcPlaces[to + 2]!;
      const v1x: number = srcSpeeds[to]!;
      const v1y: number = srcSpeeds[to + 1]!;
      const v1z: number = srcSpeeds[to + 2]!;
      px = h00 * p0x + h10 * v0x + h01 * p1x + h11 * v1x;
      py = h00 * p0y + h10 * v0y + h01 * p1y + h11 * v1y;
      pz = h00 * p0z + h10 * v0z + h01 * p1z + h11 * v1z;
      if (speeds !== null) {
        sx = dh00 * p0x + dh10 * v0x + dh01 * p1x + dh11 * v1x;
        sy = dh00 * p0y + dh10 * v0y + dh01 * p1y + dh11 * v1y;
        sz = dh00 * p0z + dh10 * v0z + dh01 * p1z + dh11 * v1z;
      }
    } else {
      px = srcPlaces[from]!;
      py = srcPlaces[from + 1]!;
      pz = srcPlaces[from + 2]!;
    }
    if (hasLink) {
      // Rotate arm `p` by link quaternion `q`: p + 2 * (q_xyz x (q_xyz x p + w * p)).
      const tx: number = 2 * (qy * pz - qz * py);
      const ty: number = 2 * (qz * px - qx * pz);
      const tz: number = 2 * (qx * py - qy * px);
      const rx: number = px + qw * tx + (qy * tz - qz * ty);
      const ry: number = py + qw * ty + (qz * tx - qx * tz);
      const rz: number = pz + qw * tz + (qx * ty - qy * tx);
      if (speeds !== null) {
        const stx: number = 2 * (qy * sz - qz * sy);
        const sty: number = 2 * (qz * sx - qx * sz);
        const stz: number = 2 * (qx * sy - qy * sx);
        const rsx: number = sx + qw * stx + (qy * stz - qz * sty);
        const rsy: number = sy + qw * sty + (qz * stx - qx * stz);
        const rsz: number = sz + qw * stz + (qx * sty - qy * stx);
        speeds[out] = rsx + vx + (wy * rz - wz * ry);
        speeds[out + 1] = rsy + vy + (wz * rx - wx * rz);
        speeds[out + 2] = rsz + vz + (wx * ry - wy * rx);
      }
      places[out] = rx + fx;
      places[out + 1] = ry + fy;
      places[out + 2] = rz + fz;
    } else {
      places[out] = px;
      places[out + 1] = py;
      places[out + 2] = pz;
      if (speeds !== null) {
        speeds[out] = sx;
        speeds[out + 1] = sy;
        speeds[out + 2] = sz;
      }
    }
  }
  return { places, speeds };
}
