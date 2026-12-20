import type { IAutoMoviePhysicalHullFaces, IAutoMovieVector3 } from "@automovie/interface";

import { prepareReadPhysicalHullFacesPoint } from "../convex-hull/physical-hull/prepareReadPhysicalHullFacesPoint";
import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import { closestPreparedSegmentPoints } from "../segment-geometry/closestPreparedSegmentPoints";
import { prepareClosestSegment } from "../segment-geometry/prepareClosestSegment";
import { add, cross, dot, length, normalize, scale, subtract } from "../vectors/vector3";
import { solveCoverHeat } from "./solveCoverHeat";

// Pinocchio-autorig 14fe424b0842 AttachWeights/AttachWeights.cpp:157-184,
// Pinocchio/mesh.cpp:132-147. Apply the bounding-box scale to differences
// only. The common translation cancels from all heat and visibility terms.
export function coverWeights(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  triangles: readonly number[],
  bars: readonly [IAutoMovieVector3, IAutoMovieVector3][],
): Float64Array[] {
  const points = hull.vertices;
  const n: number = points.length;
  const min = { ...points[0]! };
  const max = { ...points[0]! };
  for (const point of points) for (const axis of ["x", "y", "z"] as const) {
    min[axis] = Math.min(min[axis], point[axis]);
    max[axis] = Math.max(max[axis], point[axis]);
  }
  const unit: number = 0.9 / Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
  const normals = points.map(() => ({ x: 0, y: 0, z: 0 }));
  const areas: Float64Array = new Float64Array(n);
  const diagonal: Float64Array = new Float64Array(n);
  const rows = points.map(() => new Map<number, number>());
  // Pinocchio/attachment.cpp:80-86,112-120,138-158. Accumulate twice
  // each incident triangle area and the two cotangents opposite each edge.
  for (let i: number = 0; i < triangles.length; i += 3) {
    const a: number = triangles[i]!;
    const b: number = triangles[i + 1]!;
    const c: number = triangles[i + 2]!;
    const ab = scale(subtract(points[b]!, points[a]!), unit);
    const ac = scale(subtract(points[c]!, points[a]!), unit);
    const bc = scale(subtract(points[c]!, points[b]!), unit);
    const face = cross(ab, ac);
    const area: number = length(face);
    if (!(area > 0)) throw new RangeError("Collapsed cover triangle");
    const normal = normalize(face);
    for (const vertex of [a, b, c]) {
      normals[vertex] = add(normals[vertex]!, normal);
      areas[vertex]! += area;
    }
    edge(b, c, dot(ab, ac) / (area + 1e-6));
    edge(c, a, -dot(ab, bc) / (area + 1e-6));
    edge(a, b, dot(ac, bc) / (area + 1e-6));
  }
  const edges: IQuadraticEdge[] = [];
  for (const [row, entries] of rows.entries())
    for (const [column, value] of entries) edges.push({ row, column, value });

  // Pinocchio/attachment.cpp:35-42,88-103,123-136,165-176 and
  // Pinocchio/attachment.h:38-54,71. A convex hull's distance sublevel
  // set is convex. Testing the projected endpoint covers the whole ray.
  // The final 1.00001 tie window is inside the 1.0001 visibility window.
  const distance = prepareReadPhysicalHullFacesPoint(hull, false);
  const axes = bars.map(([a, b]) => prepareClosestSegment(a, b));
  const loads = bars.map(() => new Float64Array(n));
  let heated: boolean = false;
  for (const [i, point] of points.entries()) {
    const vertex = prepareClosestSegment(point, point);
    const near = axes.map((axis) => closestPreparedSegmentPoints(axis, vertex));
    const closest: number = Math.min(...near.map((item) => item.distance));
    const outward = normalize(normals[i]!);
    const visible: number[] = [];
    for (const [j, item] of near.entries()) {
      if (item.distance <= closest * 1.00001 &&
        dot(normalize(subtract(point, item.pointA)), outward) > 0.5 &&
        distance(item.pointA) * unit <= 0.002) visible.push(j);
    }
    if (!visible.length) continue;
    heated = true;
    const heat: number = visible.length * (areas[i]! + 1e-10) / (unit * closest + 1e-8) ** 2;
    diagonal[i]! += heat;
    for (const j of visible) loads[j]![i] = heat;
  }
  if (!heated) throw new RangeError("No nearest cover bone is visible from the surface");
  const weights = solveCoverHeat(diagonal, edges, loads);
  // Pinocchio/attachment.cpp:177-194. Discard tiny contributions before
  // normalizing each vertex, including ties between visible bones.
  for (let i: number = 0; i < n; ++i) {
    let total: number = 0;
    for (const column of weights) {
      const value: number = column[i]!;
      column[i] = value > 1e-8 ? Math.min(1, value) : 0;
      total += column[i]!;
    }
    if (!(total > 0)) throw new RangeError(`Cover vertex ${i} has no positive heat weight`);
    for (const column of weights) column[i]! /= total;
  }
  return weights;

  function edge(a: number, b: number, cotangent: number): void {
    diagonal[a]! += cotangent;
    diagonal[b]! += cotangent;
    const row = rows[Math.min(a, b)]!;
    const column: number = Math.max(a, b);
    row.set(column, (row.get(column) ?? 0) - cotangent);
  }
}
