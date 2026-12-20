import type {
  IAutoMovieEnvironmentWalkable, IAutoMovieVector3,
} from "@automovie/interface";

import { rotateVector } from "../rotation/quaternion";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { add, scale } from "../vectors/vector3";
import type { IEnvironmentState } from "./IEnvironmentState";

// RecastFilter.cpp:176-201 removes inadequate headroom before erosion.
// For convex boundary rings use the half-plane form of the inward offset.
// Clipper2 clipper.offset.cpp:455-478 computes the corresponding mitres.
export function walkableRegions(
  state: IEnvironmentState, spaceId: string, { radius, height }: IAutoMovieEnvironmentWalkable.IAgent,
): IAutoMovieEnvironmentWalkable {
  if (!(Number.isFinite(radius) && radius >= 0 && Number.isFinite(height) && height >= 0))
    throw new RangeError("Invalid agent size");
  const regions: IAutoMovieEnvironmentWalkable.IRegion[] = [];
  for (const patch of state.patches) {
    const support = patch.support;
    if (support.spaceId !== spaceId || !patch.walkable || (patch.headroom ?? Infinity) < height) continue;
    const ground = prepareGroundRule(patch.rule);
    const boundary = offset(support.boundary, radius);
    if (boundary.length < 3) continue;
    const holes = support.holes.map((hole) => offset(hole, -radius));
    const openings: IAutoMovieEnvironmentWalkable.IOpening[] = [];
    for (const portal of state.portals) {
      if (portal.spaceId !== spaceId || portal.width < 2 * radius || (portal.height ?? Infinity) < height) continue;
      const shift = rotateVector(portal.frame.rotation, { x: portal.width / 2 - radius, y: 0, z: 0 });
      openings.push({ portalId: portal.id, from: add(portal.frame.position, scale(shift, -1)),
        to: add(portal.frame.position, shift) });
    }
    const { surfaceId, availableStart } = support;
    regions.push({ id: surfaceId, boundary, holes, openings, seams: [],
      patches: [{ surfaceId, availableStart, boundary, holes }] });

    function offset(ring: readonly IAutoMovieVector3[], distance: number): IAutoMovieVector3[] {
      if (!distance) return [...ring];
      let area: number = 0;
      for (const [i, a] of ring.entries()) {
        const b = ring[(i + 1) % ring.length]!;
        area += a.x * b.z - a.z * b.x;
      }
      const edges = ring.map((a, i: number) => {
        const b = ring[(i + 1) % ring.length]!;
        const dx: number = b.x - a.x;
        const dz: number = b.z - a.z;
        const norm: number = Math.hypot(dx, dz) * Math.sign(area);
        if (!norm) throw new RangeError("Invalid navigation ring");
        return { x: -dz / norm, z: dx / norm, a };
      });
      const result: IAutoMovieVector3[] = [];
      for (const [i, curr] of edges.entries()) {
        const prev = edges[(i + edges.length - 1) % edges.length]!;
        const determinant: number = prev.x * curr.z - prev.z * curr.x;
        if (determinant * area < 0) throw new RangeError("A concave navigation offset needs a decomposed region");
        const divisor: number = 1 + prev.x * curr.x + prev.z * curr.z;
        if (!(divisor > 0)) throw new RangeError("Reversed navigation edge");
        const x: number = curr.a.x + distance * (prev.x + curr.x) / divisor;
        const z: number = curr.a.z + distance * (prev.z + curr.z) / divisor;
        result.push({ x, y: ground.height(x, z), z });
      }
      for (const [i, p] of result.entries()) {
        const q = result[(i + 1) % result.length]!;
        const edge = edges[i]!;
        if (((q.x - p.x) * edge.z - (q.z - p.z) * edge.x) * area <= 0) return [];
      }
      return result;
    }
  }
  return { spaceId, regions };
}
