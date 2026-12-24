import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
import { clipPlanarPolygonEdge } from "../planar-region/clipPlanarPolygonEdge";
import { mixGroundHeight as interpolate } from "../surface-ground/mixGroundHeight";

/**
 * Clip two convex XY polygons in one unit, retaining the subject's winding.
 *
 * Both windings are accepted. A zero-area boundary yields an empty result.
 * Point and line contacts may survive. Supply well-scaled convex rings.
 * Unrepresentable distances and coordinates yield a geometry finding.
 */
export function intersectConvexPolygons(
  subject: readonly (readonly [number, number])[],
  boundary: readonly (readonly [number, number])[],
): IAutoMovieResult<[number, number][], IAutoMovieGeometryError, null> {
  const signed: number = measureTuplePlanarArea(boundary);
  // Own boundary area sum can overflow binary64 on large polygons.
  if (Math.abs(signed) === Infinity)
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
        const u: number = dx * (p[1] - a[1]);
        const v: number = dy * (p[0] - a[0]);
        const distance: number = sense * (u - v);
        // Own edge-distance products or difference can overflow binary64.
        if (
          Math.abs(u) === Infinity ||
          Math.abs(v) === Infinity ||
          Math.abs(distance) === Infinity
        )
          failed = true;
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
        // Own edge crossing interpolation can overflow binary64.
        if (Math.abs(x) === Infinity || Math.abs(y) === Infinity) failed = true;
        return [x, y];
      },
    );
    if (failed)
      return refuseGeometry("measurement", "The clipping distance or crossing exceeds binary64.",
        { path: `$input.boundary[${i}]`, value: [a, b] });
  }
  return { success: true, value: polygon };
}
