import type {
  IAutoMovieEnvironmentWalkable, IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { rotateVector } from "../rotation/quaternion";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { flatDoubledArea } from "../planar-area/flatDoubledArea";
import { add, scale } from "../vectors/vector3";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentFaults } from "./environmentFaults";
import { planPieces } from "./planPieces";
import { walkableGroups } from "./walkableGroups";
import { walkableSection } from "./walkableSection";

// RecastFilter.cpp:176-201 removes inadequate headroom before erosion.
// Clipper2 4be46556 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270,336-361
// and CPP/Tests/TestOffsets.cpp:102-125. Offset only the exposed perimeter.
// A floor on which the way of the agent cannot be found is told, and the others are given.
export function walkableRegions(
  state: Pick<IEnvironmentState, "patches" | "portals">, spaceId: string,
  agent: IAutoMovieEnvironmentWalkable.IAgent,
  tell: (fault: EnvironmentFault) => void = (fault) => { throw fault; },
): IAutoMovieEnvironmentWalkable {
  for (const key of ["radius", "height"] as const) if (agent[key] < 0)
    tell(new EnvironmentFault(["agent", key], `An agent's ${key} below zero is taken as none`, undefined, undefined, agent[key]));
  const radius: number = Math.max(0, agent.radius);
  const height: number = Math.max(0, agent.height);
  const regions: IAutoMovieEnvironmentWalkable.IRegion[] = [];
  const eligible = state.patches.filter((patch) => patch.support.spaceId === spaceId &&
    patch.walkable && (patch.headroom ?? Infinity) >= height);
  const eps = placeWeldDistance(eligible.flatMap(({ support }) => support.boundary));
  for (const group of walkableGroups(eligible, tell)) try {
    region(group);
  } catch (error) {
    const { surfaceId } = group.rows[0]!.support;
    for (const fault of environmentFaults(error, []))
      tell(new EnvironmentFault(fault.segments, `${fault.message} on ${surfaceId}, which is left out`));
  }
  return { spaceId, regions };

  function region(group: ReturnType<typeof walkableGroups>[number]): void {
    const ground = group;
    const boundary = offset(group.boundary, radius);
    if (boundary.length < 3) return;
    const holes = group.holes.map((hole) => offset(hole, -radius));
    const id = group.rows[0]!.support.surfaceId;
    const pieces = planPieces(boundary, holes, id);
    const section = walkableSection(pieces, group.height);
    const contains = prepareSurfaceContainsPoint(group.boundary);
    const voids = group.holes.map((h) => prepareSurfaceContainsPoint(h, false));
    const openings: IAutoMovieEnvironmentWalkable.IOpening[] = [];
    for (const portal of state.portals) {
      if (portal.spaceId !== spaceId || portal.width < 2 * radius || (portal.height ?? Infinity) < height) continue;
      const p = portal.frame.position;
      if (!contains(p) || voids.some((test) => test(p)) || Math.abs(group.height(p.x, p.z) - p.y) > eps) continue;
      const shift = rotateVector(portal.frame.rotation, { x: portal.width / 2 - radius, y: 0, z: 0 });
      let center = p;
      for (const ring of [group.boundary, ...group.holes]) {
        const winding = Math.sign(area(ring)) * (ring === group.boundary ? 1 : -1);
        for (const [i, a] of ring.entries()) {
          const b = ring[(i + 1) % ring.length]!;
          const length = hypotBinary64(b.x - a.x, b.z - a.z);
          const nx = (a.z - b.z) / length;
          const nz = (b.x - a.x) / length;
          const along = (p.x - a.x) * nz - (p.z - a.z) * nx;
          if (along < -eps || along > length + eps || Math.abs((p.x - a.x) * nx + (p.z - a.z) * nz) > eps ||
            Math.abs(shift.x * nx + shift.z * nz) > eps) continue;
          center = { x: p.x + winding * radius * nx, y: p.y, z: p.z + winding * radius * nz };
        }
      }
      for (const [from, to] of section(add(center, scale(shift, -1)), add(center, shift)))
        openings.push({ portalId: portal.id, from, to });
    }
    const seams = group.seams.flatMap(({ surfaces, points }) => points.slice(1).flatMap((p, i) =>
      section(points[i]!, p).map((points) => ({ surfaces, points }))));
    const patches: IAutoMovieEnvironmentWalkable.IPatch[] = [];
    const clips = pieces.map(prepareClipConvexPlan);
    for (const { support } of group.rows) {
      const { surfaceId, availableStart } = support;
      if (!radius) patches.push({ surfaceId, availableStart, boundary: support.boundary, holes: support.holes });
      else if (group.rows.length === 1 || group.rows[0]!.rule.kind === "graded" && surfaceId === id)
        patches.push({ surfaceId, availableStart, boundary, holes });
      else for (const ring of planPieces([...support.boundary], support.holes.map((h) => [...h]), surfaceId))
        for (const clip of clips) {
          const polygon = clip(ring);
          if (2 * Math.abs(area(polygon)) <= flatDoubledArea(polygon, "x", "z")) continue;
          patches.push({ surfaceId, availableStart, holes: [], boundary: polygon.map(({ x, z }) =>
            ({ x, y: group.height(x, z), z })) });
        }
    }
    regions.push({ id, boundary, holes, openings, seams, patches });

    function area(ring: readonly IAutoMovieVector3[]): number {
      return ring.length < 3 ? 0 : measurePlanarArea(ring.map((p) => ({ x: p.x, y: p.z })));
    }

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
        const norm: number = hypotBinary64(dx, dz) * Math.sign(area);
        if (!norm) throw new RangeError("Invalid navigation ring");
        return { x: -dz / norm, z: dx / norm, a };
      });
      const result: IAutoMovieVector3[] = [];
      for (const [i, curr] of edges.entries()) {
        const prev = edges[(i + edges.length - 1) % edges.length]!;
        const divisor: number = 1 + prev.x * curr.x + prev.z * curr.z;
        if (divisor <= 0) throw new RangeError("Reversed navigation edge");
        const x: number = curr.a.x + distance * (prev.x + curr.x) / divisor;
        const z: number = curr.a.z + distance * (prev.z + curr.z) / divisor;
        result.push({ x, y: ground.height(x, z), z });
      }
      for (const [i, p] of result.entries()) {
        const q = result[(i + 1) % result.length]!;
        const edge = edges[i]!;
        if (((q.x - p.x) * edge.z - (q.z - p.z) * edge.x) * area <= 0) {
          if (edges.some((v, k) => {
            const u = edges[(k + edges.length - 1) % edges.length]!;
            return (u.x * v.z - u.z * v.x) * area < 0;
          })) throw new RangeError("Agent offset splits or collapses a concave boundary");
          return [];
        }
      }
      return result;
    }
  }
}
