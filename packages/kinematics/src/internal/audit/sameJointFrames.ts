import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieRigidTransform as Frame } from "@automovie/interface";

/** Compare the displayed carriers, allowing both quaternion representatives. */
export function sameJointFrames(a: ReadonlyMap<string, Frame>, b: ReadonlyMap<string, Frame>): boolean {
  if (a.size !== b.size) return false;
  for (const [name, { position, rotation: q }] of a) {
    const other = b.get(name);
    if (!other || !V.equals(position, other.position)) return false;
    const r = other.rotation;
    if (!(V.equals(q, r) && q.w === r.w) &&
        !(q.x === -r.x && q.y === -r.y && q.z === -r.z && q.w === -r.w)) return false;
  }
  return true;
}
