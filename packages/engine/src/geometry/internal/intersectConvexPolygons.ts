import { AutoMovieEnginePlanarArea } from "../AutoMovieEnginePlanarArea";
import { clipPlanarPolygonEdge } from "./clipPlanarPolygonEdge";

/*
 * Intersect two convex planar polygons in one common coordinate unit.
 *
 * Sutherland-Hodgman clipping retains the subject's winding and includes the
 * clipping edges. The subject and boundary may wind either way. Inputs must be
 * finite, convex and numerically well scaled. A zero-area boundary returns
 * empty; point/line contact may return a nonempty zero-area outline. Binary64
 * arithmetic has no directed rounding or independent convexity validation.
 *
 * The boundary's winding comes from the translated shared area, so a boundary
 * far from the origin keeps its true orientation.
 */
export function intersectConvexPolygons(
  subject: readonly (readonly [number, number])[],
  boundary: readonly (readonly [number, number])[],
): [number, number][] {
  const signed: number = AutoMovieEnginePlanarArea.measureTuples(boundary);
  if (signed === 0) return [];
  const sense: number = Math.sign(signed);
  let polygon: [number, number][] = subject.map(
    (p: readonly [number, number]): [number, number] => [...p],
  );
  for (let i: number = 0; i < boundary.length && polygon.length !== 0; ++i) {
    const a: readonly [number, number] = boundary[i]!;
    const b: readonly [number, number] = boundary[(i + 1) % boundary.length]!;
    polygon = clipPlanarPolygonEdge(
      polygon,
      (p: [number, number]): number =>
        sense * ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])),
      0,
      // A crossing whose end lies on the edge would duplicate that kept vertex.
      (
        previous: [number, number],
        current: [number, number],
        dp: number,
        dc: number,
      ): [number, number] | undefined => {
        if (dp === 0 || dc === 0) return undefined;
        const t: number = dp / (dp - dc);
        return [
          previous[0] + t * (current[0] - previous[0]),
          previous[1] + t * (current[1] - previous[1]),
        ];
      },
    );
  }
  return polygon;
}
