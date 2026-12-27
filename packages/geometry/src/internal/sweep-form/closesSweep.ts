import { weldDistance } from "../mesh-topology/weldDistance";
import { distance } from "../vectors/vector3";
import type { ISweepMeshRing } from "./ISweepMeshRing";

/** Whether a sweep comes back to its first ring, point for point, so that it has no ends. */
export function closesSweep(rings: readonly ISweepMeshRing[]): boolean {
  const first = rings[0]!.points;
  const last = rings.at(-1)!.points;
  let reach: number = 0;
  for (const { x, y, z } of first)
    reach =
    Math.max(reach, Math.abs(x), Math.abs(y), Math.abs(z));
  // Two rings between them leave a room inside the walls.
  return rings.length > 3 && first.length === last.length
    && first.every((point, k) => distance(point, last[k]!) <= weldDistance(reach));
}
