import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IInterval } from "../built-space-slice/IInterval";

/**
 * The parameters where the line is nearer than `radius` in plan to a point.
 */
export function disc(
  from: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  centre: IAutoMovieVector3,
  radius: number,
): IInterval | null {
  const rx: number = from.x - centre.x;
  const rz: number = from.z - centre.z;
  const a: number = direction.x * direction.x + direction.z * direction.z;
  const b: number = 2 * (direction.x * rx + direction.z * rz);
  const c: number = rx * rx + rz * rz - radius * radius;
  if (a === 0) return c < 0 ? { lo: -Infinity, hi: Infinity } : null;
  const discriminant: number = b * b - 4 * a * c;
  if (discriminant <= 0) return null;
  const root: number = Math.sqrt(discriminant);
  return { lo: (-b - root) / (2 * a), hi: (-b + root) / (2 * a) };
}
