import { AutoMovieGeometryMath } from "@automovie/geometry";

const GLOBE_FRONT: number = 0.45;

/**
 * Lay a globe on a square image centred on its gaze axis (`+X`).
 *
 * The front hemisphere projects orthogonally along the gaze so the iris keeps
 * its round shape and uniform scale. The back hemisphere packs into an outer
 * ring around it. Each vertex receives one UV pair with zero vertex splits.
 *
 * @param positions Globe vertices about its centre, local frame, metres.
 * @param turn Rotation about the gaze axis, radians.
 * @returns Two texture coordinates per vertex in `[0, 1]`.
 */
export function unwrapHumanGlobe(
  positions: ArrayLike<number>,
  turn: number = 0,
): Float32Array {
  const count: number = positions.length / 3;
  let equator: number = 0;
  for (let v: number = 0; v < positions.length; v += 3)
    equator = Math.max(equator, AutoMovieGeometryMath.hypot(positions[v + 1]!, positions[v + 2]!));
  if (equator <= 0) throw new RangeError("A globe needs a positive radius.");
  const uvs: Float32Array = new Float32Array(2 * count).fill(0.5);
  const cos: number = AutoMovieGeometryMath.cos(turn);
  const sin: number = AutoMovieGeometryMath.sin(turn);
  for (let v: number = 0; v < count; ++v) {
    const y: number = positions[3 * v + 1]!;
    const z: number = positions[3 * v + 2]!;
    const rho: number = AutoMovieGeometryMath.hypot(y, z);
    if (rho === 0) {
      if (positions[3 * v]! < 0) uvs[2 * v] = 1;
      continue;
    }
    const radius: number = positions[3 * v]! >= 0
      ? (GLOBE_FRONT * rho) / equator
      : 0.5 - ((0.5 - GLOBE_FRONT) * rho) / equator;
    uvs[2 * v] = 0.5 + (radius * (cos * z - sin * y)) / rho;
    uvs[2 * v + 1] = 0.5 + (radius * (sin * z + cos * y)) / rho;
  }
  return uvs;
}
