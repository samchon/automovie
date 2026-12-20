import type { IAutoMovieEnvironmentWalkable, IAutoMovieVector3 } from "@automovie/interface";

import { measurePlanarArea } from "../planar-area/measurePlanarArea";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { SURFACE_EDGE_TOLERANCE } from "../world-surface-height/SURFACE_EDGE_TOLERANCE";
import type { IEnvironmentState } from "./IEnvironmentState";

// RecastNavigation 9f4ce64458dfae86e1239c525ddc219c4e9e06f1
// Detour/Source/DetourNavMesh.cpp:304-356,391-426 and Recast/Source/RecastMesh.cpp:522-539.
// Split partial common edges at both ends before walking the remaining perimeter.
// The SDK has no implicit climb allowance. Adjacent storeys never join this way.
export function walkableGroups(patches: readonly IEnvironmentState.IPatch[]) {
  type V = IAutoMovieVector3;
  type Seam = IAutoMovieEnvironmentWalkable.ISeam;
  const eps = SURFACE_EDGE_TOLERANCE;
  const groups = patches.filter((p) => !p.finish).map((patch) => {
    const { support } = patch;
    const boundary = [...support.boundary];
    if (measurePlanarArea(boundary.map((p) => ({ x: p.x, y: p.z }))) < 0) boundary.reverse();
    const rows = [patch, ...patches.filter((p) => p.finish && p.support.entryId === support.entryId)];
    const seams: Seam[] = [];
    for (const row of rows.slice(1)) {
      const ring = row.support.boundary;
      seams.push({ surfaces: [support.surfaceId, row.support.surfaceId], points: [...ring, ring[0]!] });
    }
    return { boundary, rows, seams, holes: support.holes.map((ring) => [...ring]),
      height: prepareGroundRule(patch.rule).height };
  });
  for (let i = 0; i < groups.length; ++i) {
    const target = groups[i]!;
    for (let j = i + 1; j < groups.length;) {
      const other = groups[j]!;
      const seam = join(target.boundary, other.boundary);
      if (!seam) { ++j; continue; }
      const { from, to, ring } = seam;
      target.seams.push({ surfaces: [target.rows[0]!.support.surfaceId, other.rows[0]!.support.surfaceId],
        points: [from, to] }, ...other.seams);
      target.rows.push(...other.rows);
      target.holes.push(...other.holes);
      target.boundary = ring;
      groups.splice(j, 1);
      j = i + 1;
    }
  }
  return groups;

  function join(a: V[], b: V[]) {
    for (const [i, p] of a.entries()) {
      const q = a[(i + 1) % a.length]!;
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      const length = Math.hypot(dx, dz);
      if (!length) throw new RangeError("Collapsed navigation edge");
      const along = (r: V) => ((r.x - p.x) * dx + (r.z - p.z) * dz) / length;
      const offset = (r: V) => ((r.z - p.z) * dx - (r.x - p.x) * dz) / length;
      for (const [j, r] of b.entries()) {
        const s = b[(j + 1) % b.length]!;
        if (Math.abs(offset(r)) > eps || Math.abs(offset(s)) > eps) continue;
        const u = along(r);
        const v = along(s);
        const lo = Math.max(0, v);
        const hi = Math.min(length, u);
        if (hi - lo <= eps) continue;
        const at = (t: number): V => ({ x: p.x + dx * t / length, z: p.z + dz * t / length,
          y: p.y + (q.y - p.y) * t / length });
        if ([lo, hi].some((t) => Math.abs(at(t).y - (s.y + (r.y - s.y) * (t - v) / (u - v))) > eps)) continue;
        const ring: V[] = [];
        const append = (x: V): void => {
          if (!ring.length || !same(ring.at(-1)!, x)) ring.push(x);
        };
        for (let k = 1; k <= a.length; ++k) append(a[(i + k) % a.length]!);
        for (let k = 1; k <= b.length; ++k) append(b[(j + k) % b.length]!);
        if (same(ring[0]!, ring.at(-1)!)) ring.pop();
        return { ring, from: at(lo), to: at(hi) };
      }
    }
    return null;
  }
  function same(a: V, b: V): boolean {
    return Math.hypot(a.x - b.x, a.z - b.z) <= eps;
  }
}
