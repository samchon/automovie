import { AutoMovieCoreGarmentWearer, AutoMovieCorePlanarGeometry as Planar } from "@automovie/core";
import type { IAutoMovieGarmentSection, IAutoMovieGarmentWearer, IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieHumanGarmentWearer as Wearer } from "../../generation/body/measurement/AutoMovieHumanGarmentWearer";
import { refuseGarmentWearer } from "./refuseGarmentWearer";

/**
 * Intersect triangles with the horizontal plane. Use the lower endpoint
 * first and a half-open height interval so adjacent faces share one hit
 * even at a vertex. Split each chord at both anatomical planes before
 * summing its Euclidean lengths, preserving the actual concave section.
 */
export function garmentWearerSection(wearer: IAutoMovieGarmentWearer, center: IAutoMovieVector3): Wearer.Result<IAutoMovieGarmentSection> {
  const {positions,indices,accepts} = wearer;
  if (![center.x,center.y,center.z].every(Number.isFinite) || indices.length % 3 || positions.length % 3)
    return refuseGarmentWearer("center",center,"Invalid measurement frame or triangle layout.");
  const axis: Wearer.Result<IAutoMovieVector3> = AutoMovieCoreGarmentWearer.leftAxis(wearer.joints);
  if (!axis.success) return axis;
  const left: IAutoMovieVector3 = axis.value;
  let rows: Uint32Array | undefined;
  try {
    rows = AutoMovieCoreGarmentWearer.rows(wearer, accepts);
  } catch (error) {
    return refuseGarmentWearer("physicalVertices", center, String(error));
  }
  const points: IAutoMovieVector2[] = [];
  const neighbors: number[][] = [];
  const lookup: Map<string,number> = new Map();
  function hit(a: number,b: number): number {
    // At the lower endpoint every incident edge hits the same physical
    // vertex. Inside an edge, both endpoints must agree across the seam.
    const key: string = center.y === positions[a+1] ? String(a) : a + ":" + b;
    const prior: number | undefined = lookup.get(key);
    if (prior !== undefined) return prior;
    const u: number = (center.y-positions[a+1]!)/(positions[b+1]!-positions[a+1]!);
    const x: number = positions[a]! + u*(positions[b]!-positions[a]!) - center.x;
    const y: number = positions[a+2]! + u*(positions[b+2]!-positions[a+2]!) - center.z;
    const id: number = points.length;
    lookup.set(key,id);
    // Forward is left cross up in the right-handed wearer frame.
    points.push({ x: left.x * x + left.z * y, y: left.x * y - left.z * x });
    neighbors.push([]);
    return id;
  }
  for (let i: number = 0; i < indices.length; i+=3) {
    const triangle: number[] = [indices[i]!,indices[i+1]!,indices[i+2]!];
    if (triangle.some((v: number): boolean => !Number.isInteger(v) || v<0 || 3*v>=positions.length))
      return refuseGarmentWearer("indices",i,"Invalid triangle vertex.");
    if (rows)
      for (let j: number = 0; j < 3; ++j) triangle[j] = rows[triangle[j]!]!;
    if (accepts && !triangle.every(accepts)) continue;
    const cuts: number[] = [];
    for (let j: number = 0; j < 3; ++j) {
      const a: number = 3*triangle[j]!;
      const b: number = 3*triangle[(j+1)%3]!;
      if (!Number.isFinite(positions[a]) || !Number.isFinite(positions[a+1]) || !Number.isFinite(positions[a+2]))
        return refuseGarmentWearer("positions",a,"Nonfinite skin coordinate.");
      const low: boolean = positions[a+1]! <= center.y;
      if (low !== (positions[b+1]! <= center.y)) cuts.push(low ? hit(a,b) : hit(b,a));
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
  let prior: number = -1;
  let current: number = first;
  do {
    loop.push(points[current]!);
    const adjacent: number[] = neighbors[current]!;
    const next: number = adjacent[0] === prior ? adjacent[1]! : adjacent[0]!;
    prior = current;
    current = next;
  } while (current !== first && loop.length <= points.length);
  const origin: IAutoMovieVector2 = {x:0,y:0};
  if (loop.length < 3 || loop.length !== neighbors.filter((n: number[]): boolean => n.length > 0).length ||
      !Planar.polygonIsSimple(loop) || !Planar.pointInPolygon(origin,loop))
    return refuseGarmentWearer("section",center,"Expected one simple loop enclosing the anatomical centre.");
  const arcs: number[] = [0,0,0,0];
  for (const [i,p] of loop.entries()) {
    const q: IAutoMovieVector2 = loop[(i+1)%loop.length]!;
    if (Planar.pointOnSegment(origin,p,q)) return refuseGarmentWearer("center",center,"Centre lies on the cut.");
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
  return {success:true,value:{center:{...center},frontLeft:arcs[0]!,frontRight:arcs[1]!,backLeft:arcs[2]!,backRight:arcs[3]!}};
}
