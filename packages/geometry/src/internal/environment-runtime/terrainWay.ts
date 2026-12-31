import type {
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieHeightRule,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { heading } from "../vectors/vector3/heading";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import { TERRAIN_PIECES } from "./TERRAIN_PIECES";
import { environmentFrame } from "./environmentFrame";
import { terrainPlane } from "./terrainPlane";

// Clipper2 4be46556 CPP/Clipper2Lib/src/clipper.offset.cpp:258-270,336-361,
// CPP/Tests/TestOffsets.cpp:102-125. Offset both borders to their intersection.
// The declared grade includes the verge across the path only, never past an end.
/**
 * @reference [Clipper2](https://github.com/AngusJohnson/Clipper2): the offset of a
 * border and its miter
 */
export function terrainWay(
  owner: string, path: Omit<IAutoMovieEnvironmentPath, "points">, declared: IAutoMovieVector3[],
  bed: (ring: IAutoMovieVector3[], height: IAutoMovieHeightRule.IPlane) => void,
  face: (name: string, ring: IAutoMovieVector3[]) => void, tell: (
    reason: string,
  ) => void,
  tolerance: number,
): { from: IAutoMovieEnvironmentRouteGraph.IPortal; to: IAutoMovieEnvironmentRouteGraph.IPortal;
  sections: IAutoMovieEnvironmentRouteGraph.ISection[]
} {
  type V = IAutoMovieVector3;
  const { id, grade, width } = path;
  const verge = grade.margin ?? 0;
  const margin = Math.max(0, verge);
  // A point stated again in the same place leads nowhere, so it is passed over.
  const points = declared.filter(
    (p, i) => !i || horizontalDistance(declared[i - 1]!, p) > 0,
  );
  if (points.length < declared.length) tell("Coincident points on " + id);
  if (points.length < 2 || width <= 0)
    throw new RangeError("Invalid path " + id);
  if (verge < 0) tell("Invalid grade " + id);
  const half = width / 2 + margin;
  const legs = points.slice(1).map((b, i) => {
    const a = points[i]!;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = hypotBinary64(dx, dz);
    return {
      a,
      b,
      length,
      x: dx / length,
      z: dz / length,
      heading: heading({ x: dx, z: dz }),
    };
  });
  const bends = points.map((_, i) => {
    const a = legs[i - 1];
    const b = legs[i];
    if (!a || !b) return { trim: 0, across: (a ?? b)! };
    const d = 1 + a.x * b.x + a.z * b.z;
    if (d <= 0) throw new RangeError("Reversing bend on " + id);
    return {
      trim: half * Math.abs(a.x * b.z - a.z * b.x) / d,
      across: { x: (a.x + b.x) / d, z: (a.z + b.z) / d },
    };
  });
  const sections: IAutoMovieEnvironmentRouteGraph.ISection[] = [];
  const name = TERRAIN_PIECES.paths + "/" + id;
  const key = owner + "/" + name;
  for (const [i, leg] of legs.entries()) {
    const start = bends[i]!;
    const end = bends[i + 1]!;
    const span = leg.length - start.trim - end.trim;
    const slope = (leg.b.y - leg.a.y) / span;
    if (span <= 0 || Math.abs(slope) >= Math.min(grade.cut, grade.fill))
      throw new RangeError("Invalid remaining length " + span + " or slope " + slope + " on " + id);
    if (Math.abs(slope) > (path.maximumSlope ?? Infinity))
      tell("Slope " + slope + " of leg " + i + " exceeds the permitted grade of " + id);
    const shift = (p: V, distance: number): V => ({
      x: p.x + leg.x * distance,
      y: p.y,
      z: p.z + leg.z * distance,
    });
    const a = shift(leg.a, start.trim);
    const b = shift(leg.b, -end.trim);
    const sx = leg.x * slope;
    const sz = leg.z * slope;
    const ring = (
      p: V,
      q: V,
      w: number,
      u: Pick<V, "x" | "z"> = leg,
      v = u,
    ): V[] => [
      { x: p.x - w * u.z, y: p.y, z: p.z + w * u.x },
      { x: p.x + w * u.z, y: p.y, z: p.z - w * u.x },
      { x: q.x + w * v.z, y: q.y, z: q.z - w * v.x },
      { x: q.x - w * v.z, y: q.y, z: q.z + w * v.x },
    ];
    if (start.trim) landing(leg.a, a, start.across, leg);
    bed(ring(a, b, half), terrainPlane(a, 0, sx, sz, tolerance, tell));
    section(a, b);
    if (end.trim) landing(b, leg.b, leg, end.across);
    face(
      name + "/" + i,
      ring(leg.a, leg.b, width / 2, start.across, end.across),
    );

    function landing(
      p: V,
      q: V,
      u: Pick<V, "x" | "z">,
      v: Pick<V, "x" | "z">,
    ): void {
      const border = ring(p, q, half, u, v);
      const inner = (u.x * v.z - u.z * v.x) > 0 ? 3 : 2;
      border.splice(inner, 1);
      bed(border, { kind: "plane", slopeX: 0, slopeZ: 0, originHeight: p.y });
      section(p, q);
    }
    function section(p: V, q: V): void {
      sections.push({
        kind: p.y === q.y ? "level" : "grade",
        points: [p, q],
        spaceId: owner,
        surfaceId: path.finish
          ? key + "/" + i
          : owner + "/" + TERRAIN_PIECES.ground,
        width,
        height: null,
        availableStart: null,
      });
    }
  }
  return {
    from: {
      id: key + "/start",
      spaceId: owner,
      kind: "path",
      width,
      height: null,
      frame: environmentFrame(points[0]!, legs[0]!.heading),
    },
    to: {
      id: key + "/end",
      spaceId: owner,
      kind: "path",
      width,
      height: null,
      frame: environmentFrame(points.at(-1)!, legs.at(-1)!.heading),
    },
    sections,
  };
}
