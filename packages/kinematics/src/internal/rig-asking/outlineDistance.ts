import { AutoMovieGeometryMath } from "@automovie/geometry";

/** The distance of a point from the area of an outline in its plane, 0 inside of it. */
export function outlineDistance(
  [x, z]: Point,
  outline: readonly Point[],
): number {
  let away: number = Infinity;
  let inside: boolean = false;
  for (const [index, [ax, az]] of outline.entries()) {
    const [bx, bz]: Point = outline[(index + 1) % outline.length]!;
    const dx: number = bx - ax, dz: number = bz - az;
    const square: number = dx * dx + dz * dz;
    const share: number = square === 0
      ? 0
      : Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / square, 0), 1);
    away =
      Math.min(away, AutoMovieGeometryMath.hypot(x - ax - share * dx, z - az - share * dz));
    // A ray along the first axis leaves the area an odd number of times.
    if (az > z !== bz > z && x < ax + ((z - az) * dx) / dz) inside = !inside;
  }
  return inside ? 0 : away;
}

type Point = readonly [number, number];
