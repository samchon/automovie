import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieEngineSolidVector } from "../../geometry/AutoMovieEngineSolidVector";

/*
 * The angle between the unit normals of the two triangles a quadrilateral is
 * cut into along its diagonal `p`..`r`, radians, from `(p, q, r)` and `(p, r,
 * s)`; 0 for a planar or degenerate quadrilateral.
 */
export function gridSolidMeshBend(
  p: AutoMovieVector3Tuple,
  q: AutoMovieVector3Tuple,
  r: AutoMovieVector3Tuple,
  s: AutoMovieVector3Tuple,
): number {
  function minus(
    x: AutoMovieVector3Tuple,
    y: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    return [x[0] - y[0], x[1] - y[1], x[2] - y[2]];
  }
  const n1: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    minus(q, p),
    minus(r, p),
  );
  const n2: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    minus(r, p),
    minus(s, p),
  );
  const l1: number = AutoMovieEngineSolidVector.norm(n1);
  const l2: number = AutoMovieEngineSolidVector.norm(n2);
  if (l1 <= 0 || l2 <= 0) return 0;
  const cosine: number =
    (n1[0] * n2[0] + n1[1] * n2[1] + n1[2] * n2[2]) / (l1 * l2);
  return Math.acos(Math.max(-1, Math.min(1, cosine)));
}
