import type { AutoMovieGeometryGroundImprint } from "../../space/AutoMovieGeometryGroundImprint";

/** Whether no vertex of a body is farther than `distance` from its other place. */
export function movesWithin(
  a: AutoMovieGeometryGroundImprint.ISurface,
  b: AutoMovieGeometryGroundImprint.ISurface,
  distance: number,
): boolean {
  const p: ArrayLike<number> = a.positions,
    q: ArrayLike<number> = b.positions;
  for (let i: number = 0; i < p.length; i += 3) {
    const x: number = p[i]! - q[i]!,
      y: number = p[i + 1]! - q[i + 1]!,
      z: number = p[i + 2]! - q[i + 2]!;
    if (x * x + y * y + z * z > distance * distance) return false;
  }
  return true;
}
