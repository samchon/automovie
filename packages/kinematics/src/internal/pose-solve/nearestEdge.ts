import { AutoMovieGeometryMath } from "@automovie/geometry";

/** Measure how far a point stays inside an outline of straight edges in its plane. */
export function nearestEdge(
  outline: readonly (readonly [number, number])[],
  x: number,
  z: number,
): IInside {
  let away: number = Infinity;
  let change: readonly [number, number] = [0, 0];
  let inside: boolean = false;
  let area: number = 0;
  for (const [corner, [ax, az]] of outline.entries()) {
    const [bx, bz] = outline[(corner + 1) % outline.length]!;
    area += ax * bz - bx * az;
  }
  for (const [corner, [ax, az]] of outline.entries()) {
    const [bx, bz] = outline[(corner + 1) % outline.length]!;
    const [dx, dz] = [bx - ax, bz - az];
    const length: number = AutoMovieGeometryMath.hypot(dx, dz);
    if (length === 0) continue;
    // A ray along the first axis leaves the outline an odd number of times from inside.
    if (az > z !== bz > z && x < ax + ((z - az) * dx) / dz) inside = !inside;
    const share: number = Math.min(
      Math.max(((x - ax) * dx + (z - az) * dz) / (length * length), 0),
      1,
    );
    const [ox, oz] = [x - ax - share * dx, z - az - share * dz];
    const distance: number = AutoMovieGeometryMath.hypot(ox, oz);
    if (distance >= away) continue;
    away = distance;
    const inward: number = Math.sign(area) / length;
    change =
      distance > ON_EDGE ? [ox / distance, oz / distance] : [-dz * inward, dx * inward];
  }
  if (away <= ON_EDGE) return { value: 0, change };
  return inside
    ? { value: away, change }
    : { value: -away, change: [-change[0], -change[1]] };
}

/** How far a point lies inside an outline, and the direction in which that grows. */
interface IInside {
  /** Distance from the nearest edge, negative outside. */
  readonly value: number;

  /** Its change for one unit of each of the two coordinates of the point. */
  readonly change: readonly [first: number, second: number];
}

/** Distance from an edge below which the point shows no direction by itself. */
const ON_EDGE: number = 1e-12;
