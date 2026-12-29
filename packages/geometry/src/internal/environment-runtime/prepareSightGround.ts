import type { IAutoMovieEnvironmentGroundGeometry, IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { weldDistance } from "../mesh-topology/weldDistance";
import { prepareGroundRule } from "../surface-ground/prepareGroundRule";
import { prepareLatticeCrossing } from "../surface-line/prepareLatticeCrossing";
import { prepareSurfaceContainsPoint } from "../world-surface-height/prepareSurfaceContainsPoint";

/** Check a point sight against a bounded solid, splitting at every footprint and relief crossing. */
export function prepareSightGround(
  { rule, boundary, holes, depth }: IAutoMovieEnvironmentGroundGeometry,
): (from: IAutoMovieVector3, to: IAutoMovieVector3) => boolean | null {
  const inside = prepareSurfaceContainsPoint(boundary);
  const excluded = holes.map((ring) => prepareSurfaceContainsPoint(ring, false));
  const { height } = prepareGroundRule(rule);
  const crossings = rule.kind === "graded" ? null : prepareLatticeCrossing(rule, boundary, height);
  const rings = [boundary, ...holes];
  return (from, to) => {
    const dx = to.x - from.x, dy = to.y - from.y, dz = to.z - from.z;
    const length = hypotBinary64(dx, dy, dz);
    if (length === 0) return false;
    const dir = { x: dx / length, y: dy / length, z: dz / length };
    const eps = weldDistance(length);
    const cuts: number[] = [0, length];
    for (const ring of rings) {
      for (const [i, a] of ring.entries()) {
        const b = ring[(i + 1) % ring.length]!;
        const x = b.x - a.x, z = b.z - a.z;
        const det = dir.x * z - dir.z * x;
        if (det === 0) continue;
        const u = ((a.x - from.x) * dir.z - (a.z - from.z) * dir.x) / det;
        if (u < 0 || u > 1) continue;
        const t = ((a.x - from.x) * z - (a.z - from.z) * x) / det;
        if (t > 0 && t < length) cuts.push(t);
      }
    }
    if (crossings) {
      for (const offset of depth ? [0, depth] : [0]) {
        const origin = { ...from, y: from.y + offset };
        const roots = dx === 0 && dz === 0
          ? [(height(from.x, from.z) - origin.y) / dir.y]
          : crossings(origin, dir);
        for (const t of roots) {
          if (t <= eps || t >= length - eps) continue;
          const p = { x: from.x + dir.x * t, z: from.z + dir.z * t };
          if (inside(p) && !excluded.some((hole) => hole(p))) return true;
        }
      }
    }
    // Without a root in the footprint each open interval is wholly solid or wholly clear.
    cuts.sort((a, b) => a - b);
    let uncertain = false;
    for (let i = 1; i < cuts.length; ++i) {
      const a = cuts[i - 1]!, b = cuts[i]!;
      if (a === b) continue;
      const t = (a + b) / 2;
      const p = { x: from.x + dir.x * t, z: from.z + dir.z * t };
      if (!inside(p) || excluded.some((hole) => hole(p))) continue;
      const under = height(p.x, p.z) - (from.y + dir.y * t);
      if (under > 0 && (depth === undefined || under < depth)) return true;
      // Graded relief has no general closed form between the two footprints.
      if (!crossings) uncertain = true;
    }
    return uncertain ? null : false;
  };
}
