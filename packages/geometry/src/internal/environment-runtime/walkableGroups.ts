import type {
  IAutoMovieEnvironmentWalkable,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { placeWeldDistance } from "../mesh-topology/placeWeldDistance";
import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { collisionIndex } from "./collisionIndex";
import { planBounds } from "./planBounds";
import { sampleSeamAgreement } from "./sampleSeamAgreement";
import { shareGroundRules } from "./shareGroundRules";

// RecastNavigation 9f4ce64458dfae86e1239c525ddc219c4e9e06f1
// Detour/Source/DetourNavMesh.cpp:304-356,391-426 and Recast/Source/RecastMesh.cpp:522-539.
// Split partial common edges at both ends before walking the remaining perimeter.
// The SDK has no implicit climb allowance. Adjacent storeys never join this way.
// What keeps two floors apart or a floor out of every group is told, and the rest is grouped.
/**
 * @reference [Recast Navigation](https://github.com/recastnavigation/recastnavigation):
 * the links over partial edges and the walk of a perimeter
 */
export function walkableGroups(
  patches: readonly IEnvironmentState.IPatch[],
  tell: (fault: EnvironmentFault) => void = (fault) => {
  throw fault;
},
) {
  type V = IAutoMovieVector3;
  type Seam = IAutoMovieEnvironmentWalkable.ISeam;
  const eps = placeWeldDistance(
    patches.flatMap(({ support }) => support.boundary),
  );
  const groundOf = shareGroundRules();
  const floors = patches.filter((p) => !p.finish).map((patch, index) => {
    const { support } = patch;
    const boundary = [...support.boundary];
    if (area(boundary) < 0) boundary.reverse();
    // A corner that is stated twice bounds nothing.
    const edges = boundary.flatMap((p, i) => {
      const q = boundary[(i + 1) % boundary.length]!;
      const length = hypotBinary64(q.x - p.x, q.z - p.z);
      return length <= 0 ? [] : [{ p, q, length, dx: (q.x - p.x) / length, dz: (q.z - p.z) / length,
        cuts: [] as { lo: number; hi: number }[] }];
    });
    const contains = prepareSurfaceContainsPoint(boundary);
    const holes = support.holes.map((h) => prepareSurfaceContainsPoint(h, false));
    const ground = groundOf(patch.rule);
    const seams: Seam[] = [];
    const adjacent = new Set<number>();
    // Each clipped finish is connected. Its outer rim belongs to one floor component.
    const overlays = patches.filter((p) => p.finish && p.support.entryId === support.entryId &&
      p.support.boundary.every((point) => contains(point) && !holes.some((hole) => hole(point))));
    for (const row of overlays) for (const ring of [row.support.boundary, ...row.support.holes])
      seams.push({ surfaces: [support.surfaceId, row.support.surfaceId], points: [...ring, ring[0]!] });
    return { index, patch, edges, seams, adjacent, overlays, ground, contains, holes, bounds: planBounds(boundary, eps) };
  });
  type Edge = typeof floors[number]["edges"][number];
  const beside = collisionIndex(floors);
  // Floors that have a stretch of an edge in common meet in the plan.
  for (const [i, a] of floors.entries()) for (const b of beside(a.bounds)) {
    const j = b.index;
    if (j <= i) continue;
    for (const first of a.edges) for (const second of b.edges) {
      const { p, dx, dz, length } = first;
      const across = (r: V) => (r.z - p.z) * dx - (r.x - p.x) * dz;
      if (Math.abs(across(second.p)) > eps || Math.abs(across(second.q)) > eps)
        continue;
      const along = (r: V) => (r.x - p.x) * dx + (r.z - p.z) * dz;
      const u = along(second.p);
      const v = along(second.q);
      const lo = Math.max(0, v);
      const hi = Math.min(length, u);
      if (hi - lo <= eps) continue;
      const points = [at(first, lo), at(first, hi)];
      const seamCheck = sampleSeamAgreement({
        start: points[0]!,
        end: points[1]!,
        ruleA: a.patch.rule,
        ruleB: b.patch.rule,
        heightA: (x, z) => a.ground.height(x, z),
        heightB: (x, z) => b.ground.height(x, z),
        eps,
      });
      if (!seamCheck.agrees)
        continue;
      first.cuts.push({ lo, hi });
      second.cuts.push({ lo: u - hi, hi: u - lo });
      a.seams.push({
        surfaces: [a.patch.support.surfaceId, b.patch.support.surfaceId],
        points,
      });
      a.adjacent.add(j);
      b.adjacent.add(i);
    }
  }
  const assigned = new Set<number>();
  return floors.flatMap((seed) => {
    if (assigned.has(seed.index)) return [];
    const component = new Set([seed.index]);
    for (const index of component)
      for (const next of floors[index]!.adjacent) component.add(next);
    const members = [...component].sort((a, b) => a - b).map((i) => floors[i]!);
    const rows = members.flatMap((m) => [m.patch, ...m.overlays]);
    const seams = members.flatMap((m) => m.seams);
    const holes = members.flatMap((m) => m.patch.support.holes.map((h) => [...h]));
    const edges: { p: V; q: V }[] = [];
    const wrong = (reason: string): void => tell(new EnvironmentFault([], `${seed.patch.support.surfaceId}: ${reason}`));
    for (const member of members) {
      assigned.add(member.index);
      for (const edge of member.edges) {
        let start = 0;
        for (const { lo, hi } of edge.cuts.sort((a, b) => a.lo - b.lo)) {
          if (lo < start - eps)
            wrong("Several floors join one stretch of the edge");
          if (lo - start > eps)
            edges.push({ p: at(edge, start), q: at(edge, lo) });
          start = Math.max(start, hi);
        }
        if (edge.length - start > eps)
          edges.push({ p: at(edge, start), q: edge.q });
      }
    }
    let boundary: V[] | undefined;
    const remaining = new Set(edges);
    for (const start of remaining) {
      let edge = start;
      const loop: V[] = [];
      let closed: boolean = false;
      for (;;) {
        loop.push(edge.p);
        remaining.delete(edge);
        closed = same(edge.q, start.p);
        if (closed) break;
        const next = edges.find((candidate) => remaining.has(candidate) && same(candidate.p, edge.q));
        if (!next) break;
        edge = next;
      }
      if (!closed)
        wrong("A stretch without a closed way round is left out of the floor");
      else if (area(loop) < 0) holes.push(loop);
      else {
        if (boundary)
          wrong("Of the pieces that lie apart, the largest alone is walked on");
        if (!boundary || area(loop) > area(boundary)) boundary = loop;
      }
    }
    const outer = boundary;
    if (!outer) {
      wrong("No closed way leads round the floor, so nobody walks on it");
      return [];
    }
    // A hole of a piece that is left out goes with it.
    const within = prepareSurfaceContainsPoint(outer);
    return [{ rows, seams, boundary: outer, holes: holes.filter((ring) => ring.some(within)), height }];

    function height(x: number, z: number): number {
      if (members.length === 1) return seed.ground.height(x, z);
      const point = { x, z };
      const owner = members.find((m) => m.contains(point) && !m.holes.some((
        test,
      ) => test(point)));
      if (!owner)
        throw new RangeError("No support at the eroded navigation point");
      return owner.ground.height(x, z);
    }
  });

  function at(edge: Edge, t: number): V {
    const { p, q, dx, dz, length } = edge;
    if (t <= eps) return p;
    if (t >= length - eps) return q;
    return {
      x: p.x + dx * t,
      y: p.y + (q.y - p.y) * (t / length),
      z: p.z + dz * t,
    };
  }
  function area(ring: V[]): number {
    return measurePlanarArea(ring.map((p) => ({ x: p.x, y: p.z })));
  }
  function same(a: V, b: V): boolean {
    return hypotBinary64(a.x - b.x, a.z - b.z) <= eps;
  }
}
