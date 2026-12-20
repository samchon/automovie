import { AutoMovieGeometryPlanarIntersectionOperations, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanSkinContour } from "../internal/garment-wearer/IHumanSkinContour";
import { prepareHumanSkinContours } from "../internal/garment-wearer/prepareHumanSkinContours";

/**
 * Cut an independently registered calibration mesh in the station frame.
 * The surveyed face fixes the component and phase edge. A nearby unlabelled
 * digit cannot stand in for it. Trimesh b185452cfbb1 intersections.py:53–151,
 * tests/test_section.py:129–156, with the negative half-space owning plane edges.
 */
export function prepareHumanStationCut(
  mesh: Pick<IAutoMovieGarmentWearer, "positions" | "indices" | "physicalVertices">,
): (
  station: IAutoMovieHumanSharedSkeleton.IStation,
  phaseFace: number,
  region: ReadonlySet<number>,
) => { points: IAutoMovieVector2[]; faces: number[] } {
  const cut: ReturnType<typeof prepareHumanSkinContours> = prepareHumanSkinContours({ ...mesh, joints: {} });
  return (station, phaseFace, region) => {
    const loops: IHumanSkinContour[] = cut(station.position, station.tangent);
    const loop: IHumanSkinContour | undefined = loops.find(
      (item: IHumanSkinContour): boolean => item.faces.includes(phaseFace),
    );
    if (!loop || !loop.faces.every((face: number): boolean => region.has(face)))
      throw new RangeError(`${station.id}: missing or mixed anatomical component.`);
    const adjacency: number[][] = loop.points.map((): number[] => []);
    for (const [edge, [a, b]] of loop.chords.entries()) {
      adjacency[a]!.push(edge);
      adjacency[b]!.push(edge);
    }
    if (adjacency.some((edges: number[]): boolean => edges.length !== 2))
      throw new RangeError(`${station.id}: open or branching contour.`);
    const normal: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(station.tangent, station.transverse);
    const points: IAutoMovieVector2[] = [];
    const faces: number[] = [];
    let edge: number = loop.faces.indexOf(phaseFace);
    const first: number = loop.chords[edge]![0];
    let vertex: number = first;
    for (let i: number = 0; i < loop.points.length; ++i) {
      const delta: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(loop.points[vertex]!, station.position);
      points.push({
        x: AutoMovieGeometryVector3.dot(station.transverse, delta),
        y: AutoMovieGeometryVector3.dot(normal, delta),
      });
      faces.push(loop.faces[edge]!);
      const [a, b] = loop.chords[edge]!;
      vertex = vertex === a ? b : a;
      const next: number[] = adjacency[vertex]!;
      edge = next[0] === edge ? next[1]! : next[0]!;
    }
    if (vertex !== first || new Set(faces).size !== points.length)
      throw new RangeError(`${station.id}: contour does not form one cycle.`);
    let area: number = 0;
    for (const [i, p] of points.entries()) {
      const q: IAutoMovieVector2 = points[(i + 1) % points.length]!;
      area += p.x * q.y - p.y * q.x;
      for (let j: number = i + 2; j < points.length; ++j) {
        if (i === 0 && j === points.length - 1) continue;
        if (AutoMovieGeometryPlanarIntersectionOperations.planarSegmentsMeet(
          p, q, points[j]!, points[(j + 1) % points.length]!,
        )) throw new RangeError(`${station.id}: self-intersecting section.`);
      }
    }
    if (!Number.isFinite(area) || area === 0) throw new RangeError(`${station.id}: invalid area.`);
    if (area < 0) {
      points.reverse();
      points.unshift(...points.splice(-2));
      faces.reverse();
      faces.unshift(faces.pop()!);
    }
    return { points, faces };
  };
}
