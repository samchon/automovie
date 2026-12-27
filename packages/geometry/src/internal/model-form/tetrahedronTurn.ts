import type { IAutoMovieVector3 } from "@automovie/interface";

import { cross, dot, subtract } from "../vectors/vector3";

/** Six times a tetrahedron's signed volume. */
export function tetrahedronTurn(
  [a, b, c, d]: readonly IAutoMovieVector3[],
): number {
  return dot(cross(subtract(b!, a!), subtract(c!, a!)), subtract(d!, a!));
}
