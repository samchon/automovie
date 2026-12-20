import type {
  IAutoMovieEnvironmentPath, IAutoMovieEnvironmentRouteGraph, IAutoMovieHeightRule, IAutoMovieVector3,
} from "@automovie/interface";

import { environmentFrame } from "./environmentFrame";

// Clipper2 4be46556 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270,336-361,
// CPP/Tests/TestOffsets.cpp:102-125. Offset both borders to their intersection.
// The declared grade includes the verge across the path only, never past an end.
export function terrainWay(
  owner: string, path: IAutoMovieEnvironmentPath, points: IAutoMovieVector3[],
  bed: (ring: IAutoMovieVector3[], height: IAutoMovieHeightRule.IPlane) => void,
  face: (name: string, ring: IAutoMovieVector3[]) => void,
): { from: IAutoMovieEnvironmentRouteGraph.IPortal; to: IAutoMovieEnvironmentRouteGraph.IPortal;
  sections: IAutoMovieEnvironmentRouteGraph.ISection[] } {
  type V = IAutoMovieVector3;
  const { id, grade, width } = path;
  const margin = grade.margin ?? (grade.shoulder === undefined ? width / 4 : grade.shoulder / 2);
  if (points.length < 2 || !(width > 0 && margin >= 0)) throw new RangeError("Invalid path " + id);
  const half = width / 2 + margin;
  const legs = points.slice(1).map((b, i) => {
    const a = points[i]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = Math.hypot(dx, dz);
    if (!(length > 0)) throw new RangeError("Coincident points on " + id);
    return { a, b, length, x: dx / length, z: dz / length, heading: Math.atan2(dx, dz) * 180 / Math.PI };
  });
  const bends = points.map((_, i) => {
    const a = legs[i - 1];
    const b = legs[i];
    if (!a || !b) return { trim: 0, across: (a ?? b)! };
    const d = 1 + a.x * b.x + a.z * b.z;
    if (!(d > 0)) throw new RangeError("Reversing bend on " + id);
    return { trim: half * Math.abs(a.x * b.z - a.z * b.x) / d,
      across: { x: (a.x + b.x) / d, z: (a.z + b.z) / d } };
  });
  const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
  const key = owner + "/paths/" + id;
  for (const [i, leg] of legs.entries()) {
    const start = bends[i]!;
    const end = bends[i + 1]!;
    const span = leg.length - start.trim - end.trim;
    const slope = (leg.b.y - leg.a.y) / span;
    if (!(span > 0 && Math.abs(slope) <= (path.maximumSlope ?? Infinity) &&
      Math.abs(slope) < Math.min(grade.cut, grade.fill)))
      throw new RangeError("Invalid remaining length " + span + " or slope " + slope + " on " + id);
    const shift = (p: V, distance: number): V => ({ x: p.x + leg.x * distance, y: p.y, z: p.z + leg.z * distance });
    const a = shift(leg.a, start.trim);
    const b = shift(leg.b, -end.trim);
    const sx = leg.x * slope;
    const sz = leg.z * slope;
    const ring = (p: V, q: V, w: number, u: Pick<V, "x" | "z"> = leg, v = u): V[] => [
      { x: p.x - w * u.z, y: p.y, z: p.z + w * u.x }, { x: p.x + w * u.z, y: p.y, z: p.z - w * u.x },
      { x: q.x + w * v.z, y: q.y, z: q.z - w * v.x }, { x: q.x - w * v.z, y: q.y, z: q.z + w * v.x },
    ];
    if (start.trim) landing(leg.a, a, start.across, leg);
    bed(ring(a, b, half), { kind: "plane", slopeX: sx, slopeZ: sz, originHeight: a.y - sx * a.x - sz * a.z });
    section(a, b);
    if (end.trim) landing(b, leg.b, leg, end.across);
    face("paths/" + id + "/" + i, ring(leg.a, leg.b, width / 2, start.across, end.across));

    function landing(p: V, q: V, u: Pick<V, "x" | "z">, v: Pick<V, "x" | "z">): void {
      const border = ring(p, q, half, u, v);
      const inner = (u.x * v.z - u.z * v.x) > 0 ? 3 : 2;
      border.splice(inner, 1);
      bed(border, { kind: "plane", slopeX: 0, slopeZ: 0, originHeight: p.y });
      section(p, q);
    }
    function section(p: V, q: V): void {
      sections.push({ kind: p.y === q.y ? "level" : "grade", points: [p, q], spaceId: owner,
        surfaceId: path.finish ? key + "/" + i : owner + "/ground", width, height: null, availableStart: null });
    }
  }
  return { from: { id: key + "/start", spaceId: owner, kind: "path", width, height: null,
    frame: environmentFrame(points[0]!, legs[0]!.heading) },
    to: { id: key + "/end", spaceId: owner, kind: "path", width, height: null,
      frame: environmentFrame(points.at(-1)!, legs.at(-1)!.heading) }, sections };
}
