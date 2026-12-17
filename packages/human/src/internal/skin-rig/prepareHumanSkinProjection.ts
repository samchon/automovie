import type { AutoMovieVector3Tuple } from "@automovie/interface";

/**
 * Project body points onto one rest segment in metres. Return the unbounded
 * axial fraction so joint ramps continue beyond the endpoints. Only the
 * shoulder and palm also need the distance to the finite segment.
 *
 * The orthogonal projection solves (P - A - t AB) · AB = 0. Preserve the
 * existing one-nanometre collapse threshold, treating that segment as A.
 * Keep the final division to preserve ties at equal-weight boundaries.
 */
export function prepareHumanSkinProjection(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): (px: number, py: number, pz: number, distance?: Float64Array) => number {
  const ax: number = a[0];
  const ay: number = a[1];
  const az: number = a[2];
  const dx: number = b[0] - ax;
  const dy: number = b[1] - ay;
  const dz: number = b[2] - az;
  const squared: number = dx * dx + dy * dy + dz * dz;
  if (Math.sqrt(squared) <= 1e-9)
    return (
      px: number,
      py: number,
      pz: number,
      distance?: Float64Array,
    ): number => {
    if (distance !== undefined)
        distance[0] = Math.hypot(px - ax, py - ay, pz - az);
    return 0;
  };
  return (
    px: number,
    py: number,
    pz: number,
    distance?: Float64Array,
  ): number => {
    const x: number = px - ax;
    const y: number = py - ay;
    const z: number = pz - az;
    const t: number = (x * dx + y * dy + z * dz) / squared;
    if (distance !== undefined) {
      const clamped: number = t < 0 ? 0 : t > 1 ? 1 : t;
      distance[0] =
        Math.hypot(x - clamped * dx, y - clamped * dy, z - clamped * dz);
    }
    return t;
  };
}
