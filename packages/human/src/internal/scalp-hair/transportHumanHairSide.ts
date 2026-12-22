import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Carry a side of the hair through the smallest turn between two directions.
 *
 * Ported from `transport_section` in any-hair's
 * native/src/geodesic_and_clumps.cpp at 9279ff132f (Apache-2.0, Copyright 2026
 * DSH Studio).
 *
 * @param side Unit side normal to `from`.
 * @param from Unit direction the side was read at.
 * @param to Unit direction to carry it to.
 * @returns The unit side, or null when a reversal leaves it no direction.
 */
export function transportHumanHairSide(
  side: AutoMovieVector3Tuple,
  from: AutoMovieVector3Tuple,
  to: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple | null {
  const sx: number = side[0];
  const sy: number = side[1];
  const sz: number = side[2];
  const fx: number = from[0];
  const fy: number = from[1];
  const fz: number = from[2];
  const tx: number = to[0];
  const ty: number = to[1];
  const tz: number = to[2];
  const cosine: number = fx * tx + fy * ty + fz * tz;
  if (cosine < -0.999) {
    const d: number = sx * tx + sy * ty + sz * tz;
    const rx: number = sx - d * tx;
    const ry: number = sy - d * ty;
    const rz: number = sz - d * tz;
    const len: number = Math.hypot(rx, ry, rz);
    return len > 0 ? [rx / len, ry / len, rz / len] : null;
  }
  const ax: number = fy * tz - fz * ty;
  const ay: number = fz * tx - fx * tz;
  const az: number = fx * ty - fy * tx;
  const turnX: number = ay * sz - az * sy;
  const turnY: number = az * sx - ax * sz;
  const turnZ: number = ax * sy - ay * sx;
  const inv: number = 1 / (1 + cosine);
  const rx: number = sx + turnX + inv * (ay * turnZ - az * turnY);
  const ry: number = sy + turnY + inv * (az * turnX - ax * turnZ);
  const rz: number = sz + turnZ + inv * (ax * turnY - ay * turnX);
  const len: number = Math.hypot(rx, ry, rz);
  return len > 0 ? [rx / len, ry / len, rz / len] : null;
}
