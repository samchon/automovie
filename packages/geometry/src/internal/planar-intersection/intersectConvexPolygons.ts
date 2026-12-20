import type { IAutoMovieGeometryError, IAutoMovieResult } from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { mixGroundHeight as interpolate } from "../surface-ground/mixGroundHeight";

export function intersectConvexPolygons(
  subject: readonly (readonly [number, number])[],
  boundary: readonly (readonly [number, number])[],
): IAutoMovieResult<[number, number][], IAutoMovieGeometryError, null> {
  for (const [name, points] of [["subject", subject], ["boundary", boundary]] as const)
    for (const [index, point] of points.entries())
      if (!Number.isFinite(point[0]) || !Number.isFinite(point[1]))
        return refuseGeometry("measurement", "A planar corner needs finite coordinates.",
          { path: `$input.${name}[${index}]`, value: point });
  const signed: number = measureTuplePlanarArea(boundary);
  if (!Number.isFinite(signed))
    return refuseGeometry("measurement", "The boundary area exceeds binary64.",
      { path: "$input.boundary", value: boundary });
  if (signed === 0) return { success: true, value: [] };
  const sense: number = Math.sign(signed);
  let polygon: [number, number][] = subject.map(
    (p: readonly [number, number]): [number, number] => [...p],
  );
  for (let i: number = 0; i < boundary.length && polygon.length !== 0; ++i) {
    const a: readonly [number, number] = boundary[i]!;
    const b: readonly [number, number] = boundary[(i + 1) % boundary.length]!;
    const dx: number = b[0] - a[0];
    const dy: number = b[1] - a[1];
    let failed: boolean = false;
    polygon = clipPlanarPolygonEdge(
      polygon,
      (p: [number, number]): number => {
        const distance: number = sense * (dx * (p[1] - a[1]) - dy * (p[0] - a[0]));
        if (!Number.isFinite(distance)) failed = true;
        return distance;
      },
      0,
      // A crossing whose end lies on the edge would duplicate that kept vertex.
      (
        previous: [number, number],
        current: [number, number],
        dp: number,
        dc: number,
      ): [number, number] | undefined => {
        if (dp === 0 || dc === 0) return undefined;
        // As in prepareMeshClearanceClip, normalize opposite distances before
        // subtracting. An axis-aligned edge fixes one coordinate exactly.
        const scale: number = Math.max(Math.abs(dp), Math.abs(dc));
        const t: number = dp / scale / (dp / scale - dc / scale);
        const x: number = dx === 0 ? a[0] : interpolate(previous[0], current[0], t);
        const y: number = dy === 0 ? a[1] : interpolate(previous[1], current[1], t);
        if (!Number.isFinite(x) || !Number.isFinite(y)) failed = true;
        return [x, y];
      },
    );
    if (failed)
      return refuseGeometry("measurement", "The clipping distance or crossing exceeds binary64.",
        { path: `$input.boundary[${i}]`, value: [a, b] });
  }
  return { success: true, value: polygon };
}
