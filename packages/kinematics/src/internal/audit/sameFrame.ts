import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Exact placed identity, including the antipodal representative of a unit quaternion. */
export function sameFrame(a: Frame, b: Frame): boolean {
  const q = a.rotation, r = b.rotation;
  return V.equals(a.position, b.position) && ((V.equals(q, r) && q.w === r.w) ||
    (q.x === -r.x && q.y === -r.y && q.z === -r.z && q.w === -r.w));
}
