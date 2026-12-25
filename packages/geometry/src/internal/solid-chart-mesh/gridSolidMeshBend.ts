import type { AutoMovieVector3Tuple } from "@automovie/interface";
import { acosBinary64, hypotBinary64 } from "../binary64/binary64Operations";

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
  const px: number = p[0];
  const py: number = p[1];
  const pz: number = p[2];
  const qx: number = q[0] - px;
  const qy: number = q[1] - py;
  const qz: number = q[2] - pz;
  const rx: number = r[0] - px;
  const ry: number = r[1] - py;
  const rz: number = r[2] - pz;
  const sx: number = s[0] - px;
  const sy: number = s[1] - py;
  const sz: number = s[2] - pz;
  const n1x: number = qy * rz - qz * ry;
  const n1y: number = qz * rx - qx * rz;
  const n1z: number = qx * ry - qy * rx;
  const n2x: number = ry * sz - rz * sy;
  const n2y: number = rz * sx - rx * sz;
  const n2z: number = rx * sy - ry * sx;
  const l1: number = hypotBinary64(n1x, n1y, n1z);
  const l2: number = hypotBinary64(n2x, n2y, n2z);
  if (l1 <= 0 || l2 <= 0) return 0;
  const cosine: number = (n1x * n2x + n1y * n2y + n1z * n2z) / (l1 * l2);
  return acosBinary64(Math.max(-1, Math.min(1, cosine)));
}
