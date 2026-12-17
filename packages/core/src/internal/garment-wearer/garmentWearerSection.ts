import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieResult,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieCorePlanarGeometry as Planar } from "../../architecture/AutoMovieCorePlanarGeometry";
import type { AutoMovieCoreGarmentWearer as Wearer } from "../../garment/AutoMovieCoreGarmentWearer";
import { AutoMovieCoreQuaternion as Q } from "../../math/algebra/AutoMovieCoreQuaternion";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { garmentLeftAxis } from "./garmentLeftAxis";
import { garmentWearerRows } from "./garmentWearerRows";

function refuseGarmentWearer(path: string, value: unknown, reason: string): IAutoMovieResult.IFailure<null, IAutoMovieGeometryError> {
  return refuseGeometry("measurement", reason, {
    path, value,
    expected: "A single indexed wearer generation with an identifiable torso section.",
    fix: "Check the skin generation, pose revision, selected region and measurement level.",
  });
}

/**
 * Intersect triangles with the transverse plane. Use the lower endpoint
 * first and a half-open height interval so adjacent faces share one hit
 * even at a vertex. Split each chord at both anatomical planes before
 * summing its Euclidean lengths, preserving the actual concave section.
 */
export function garmentWearerSection(
  wearer: IAutoMovieGarmentWearer,
  center: IAutoMovieVector3,
  segment: "pelvis" | "thorax" = "pelvis",
): IAutoMovieResult<Wearer.ISection, IAutoMovieGeometryError, null> {
  const {positions,indices,accepts} = wearer;
  if (![center.x,center.y,center.z].every(Number.isFinite) || indices.length % 3 || positions.length % 3)
    return refuseGarmentWearer("center",center,"Invalid measurement frame or triangle layout.");
  const orientation = wearer.orientation?.[segment];
  let left: IAutoMovieVector3;
  let up: IAutoMovieVector3;
  let front: IAutoMovieVector3;
  if (orientation) {
    if (!(Math.abs(Q.dot(orientation, orientation) - 1) <= 16 * Number.EPSILON))
      return refuseGarmentWearer("orientation", orientation, "Expected a unit segment rotation.");
    left = Q.rotateVector(orientation, { x: 0, y: 0, z: -1 });
    up = Q.rotateVector(orientation, { x: 0, y: 1, z: 0 });
    front = Q.rotateVector(orientation, { x: 1, y: 0, z: 0 });
  } else {
    const axis = garmentLeftAxis(wearer.joints, segment);
    if (!axis.success) return axis;
    left = axis.value;
    up = { x: 0, y: 1, z: 0 };
    front = { x: -left.z, y: 0, z: left.x };
  }
  const count: number = positions.length / 3;
  const active: Uint8Array | undefined = accepts && new Uint8Array(count);
  const heights: Float64Array = new Float64Array(count);
  for (let i: number = 0; i < count; ++i) {
    if (active && accepts!(i)) active[i] = 1;
    heights[i] = up.x * (positions[3*i]! - center.x) + up.y * (positions[3*i+1]! - center.y) +
      up.z * (positions[3*i+2]! - center.z);
  }
  let rows: Uint32Array | undefined;
  try {
    rows = garmentWearerRows(wearer, active && ((i: number): boolean => active[i] === 1));
  } catch (error) {
    return refuseGarmentWearer("physicalVertices", center, String(error));
  }
  const points: IAutoMovieVector2[] = [];
  const sources: [number, number][] = [];
  const neighbors: number[][] = [];
  const lookup: Map<string,number> = new Map();
  function hit(a: number,b: number): number {
    // At the lower endpoint every incident edge hits the same physical
    // vertex. Inside an edge, both endpoints must agree across the seam.
    const low: number = heights[a]!;
    const key: string = low === 0 ? String(a) : a + ":" + b;
    const prior: number | undefined = lookup.get(key);
    if (prior !== undefined) return prior;
    const u: number = -low / (heights[b]! - low);
    const x: number = positions[a*3]! + u*(positions[b*3]!-positions[a*3]!) - center.x;
    const y: number = positions[a*3+1]! + u*(positions[b*3+1]!-positions[a*3+1]!) - center.y;
    const z: number = positions[a*3+2]! + u*(positions[b*3+2]!-positions[a*3+2]!) - center.z;
    const id: number = points.length;
    lookup.set(key,id);
    sources.push(low === 0 ? [a, a] : [a, b]);
    points.push({ x: left.x*x + left.y*y + left.z*z, y: front.x*x + front.y*y + front.z*z });
    neighbors.push([]);
    return id;
  }
  const triangle: number[] = [];
  const cuts: number[] = [];
  for (let i: number = 0; i < indices.length; i+=3) {
    let selected: boolean = true;
    for (let j: number = 0; j < 3; ++j) {
      const vertex: number = indices[i+j]!;
      if (!Number.isInteger(vertex) || vertex < 0 || vertex >= count)
        return refuseGarmentWearer("indices",i+j,"Invalid triangle vertex.");
      const row: number = rows?.[vertex] ?? vertex;
      triangle[j] = row;
      if (active && !active[row]) selected = false;
    }
    if (!selected) continue;
    cuts.length = 0;
    for (let j: number = 0; j < 3; ++j) {
      const a: number = triangle[j]!;
      const b: number = triangle[(j+1)%3]!;
      if (!Number.isFinite(heights[a]))
        return refuseGarmentWearer("positions",a,"Nonfinite skin coordinate.");
      const low: boolean = heights[a]! <= 0;
      if (low !== (heights[b]! <= 0)) cuts.push(low ? hit(a,b) : hit(b,a));
    }
    if (cuts.length === 2 && cuts[0] !== cuts[1]) {
      neighbors[cuts[0]!]!.push(cuts[1]!);
      neighbors[cuts[1]!]!.push(cuts[0]!);
    }
  }
  const first: number = neighbors.findIndex((n: number[]): boolean => n.length > 0);
  if (first < 0 || neighbors.some((n: number[]): boolean => n.length !== 0 && n.length !== 2))
    return refuseGarmentWearer("section",center,"Missing, branching or open skin section.");
  const loop: IAutoMovieVector2[] = [];
  const edges: [number, number][] = [];
  let prior: number = -1;
  let current: number = first;
  do {
    loop.push(points[current]!);
    edges.push(sources[current]!);
    const adjacent: number[] = neighbors[current]!;
    const next: number = adjacent[0] === prior ? adjacent[1]! : adjacent[0]!;
    prior = current;
    current = next;
  } while (current !== first && loop.length <= points.length);
  const origin: IAutoMovieVector2 = {x:0,y:0};
  if (loop.length < 3 || loop.length !== neighbors.filter((n: number[]): boolean => n.length > 0).length ||
      !Planar.polygonIsSimple(loop) || !Planar.pointInPolygon(origin,loop))
    return refuseGarmentWearer("section",center,"Expected one simple loop enclosing the anatomical centre.");
  let area: number = 0;
  const arcs: number[] = [0,0,0,0];
  for (const [i,p] of loop.entries()) {
    const q: IAutoMovieVector2 = loop[(i+1)%loop.length]!;
    if (Planar.pointOnSegment(origin,p,q)) return refuseGarmentWearer("center",center,"Centre lies on the cut.");
    area += p.x * q.y - p.y * q.x;
    const dx: number = q.x-p.x;
    const dz: number = q.y-p.y;
    const length: number = Math.hypot(dx,dz);
    const marks: number[] = [0,1];
    for (const u of [-p.x/dx,-p.y/dz]) if (u > 0 && u < 1) marks.push(u);
    marks.sort((a: number,b: number): number => a-b);
    for (let j: number = 1; j < marks.length; ++j) {
      const u: number = (marks[j-1]!+marks[j]!)/2;
      const quadrant: number = (p.x+u*dx<0?1:0)+(p.y+u*dz<0?2:0);
      arcs[quadrant] += length*(marks[j]!-marks[j-1]!);
    }
  }
  if (!arcs.every((n: number): boolean => n>0 && Number.isFinite(n)))
    return refuseGarmentWearer("section",center,"Incomplete quadrant measurements.");
  if (area === 0 || !Number.isFinite(area))
    return refuseGarmentWearer("section", center, "Undefined winding of the skin section.");
  return { success: true, value: {
    center: { ...center }, points: loop, edges, left, front, up,
    winding: area > 0 ? "ccw" : "cw",
    frontLeft: arcs[0]!, frontRight: arcs[1]!, backLeft: arcs[2]!, backRight: arcs[3]!,
  } };
}
