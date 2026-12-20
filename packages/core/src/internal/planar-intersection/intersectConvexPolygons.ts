import { AutoMovieGeometryPlanarAreaOperations } from "@automovie/geometry";
import { AutoMovieGeometryPlanarAreaOperations as SharedPlanarArea } from "@automovie/geometry";
const clipPlanarPolygonEdge = SharedPlanarArea.clipPlanarPolygonEdge;

const measureTuplePlanarArea = AutoMovieGeometryPlanarAreaOperations.measureTuplePlanarArea;

export function intersectConvexPolygons(
  subject: readonly (readonly [number, number])[],
  boundary: readonly (readonly [number, number])[],
): [number, number][] {
  const signed: number = measureTuplePlanarArea(boundary);
  if (signed === 0) return [];
  const sense: number = Math.sign(signed);
  let polygon: [number, number][] = subject.map(
    (p: readonly [number, number]): [number, number] => [...p],
  );
  for (let i: number = 0; i < boundary.length && polygon.length !== 0; ++i) {
    const a: readonly [number, number] = boundary[i]!;
    const b: readonly [number, number] = boundary[(i + 1) % boundary.length]!;
    const dx: number = b[0] - a[0];
    const dy: number = b[1] - a[1];
    polygon = clipPlanarPolygonEdge(
      polygon,
      (p: [number, number]): number =>
        sense * (dx * (p[1] - a[1]) - dy * (p[0] - a[0])),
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
