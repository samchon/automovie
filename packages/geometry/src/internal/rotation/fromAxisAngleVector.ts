import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Exponential map from an axis-angle vector `r` (radians) to a unit quaternion,
 * using degree-2 even-polynomial Taylor series for `h^2 = 0.25 * ||r||^2 <= 1e-5`
 * (truncation error `<= 1.39e-18 < Number.EPSILON`) to avoid `0/0` and
 * `sqrt(0)` singularities near `r = 0`.
 *
 * Source: `google/GNM@786bc242b0c3` (Apache-2.0),
 * `gnm/shape/gnm_deformation_rig.py:60-66,691-708`.
 */
export function fromAxisAngleVector(
  axisAngle: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const rx: number = axisAngle.x;
  const ry: number = axisAngle.y;
  const rz: number = axisAngle.z;
  const h2: number = 0.25 * (rx * rx + ry * ry + rz * rz);
  if (h2 <= SMALL_HALF_ANGLE_SQUARED) {
    const w: number = 1 - h2 * (0.5 - h2 / 24);
    const s: number = 0.5 * (1 - h2 * (1 / 6 - h2 / 120));
    return { x: s * rx, y: s * ry, z: s * rz, w };
  }
  const h: number = Math.sqrt(h2);
  const s: number = (0.5 * Math.sin(h)) / h;
  const w: number = Math.cos(h);
  return { x: s * rx, y: s * ry, z: s * rz, w };
}

const SMALL_HALF_ANGLE_SQUARED: number = 1e-5;
