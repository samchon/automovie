import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryPolynomialRootsOperations } from "../../operations/AutoMovieGeometryPolynomialRootsOperations";
import type { IInterval } from "../built-space-slice/IInterval";

const quadraticRoots = AutoMovieGeometryPolynomialRootsOperations.quadraticRoots;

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
  // A tangent line has one root and is nowhere nearer than the radius.
  const roots: readonly number[] = quadraticRoots(a, b, c);
  return roots.length < 2
    ? null
    : { lo: Math.min(...roots), hi: Math.max(...roots) };
}
