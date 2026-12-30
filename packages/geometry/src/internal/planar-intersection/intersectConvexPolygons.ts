import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { measureTuplePlanarArea } from "../planar-area/measureTuplePlanarArea";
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
  if (signed === 0 || subject.length === 0) return { success: true, value: [] };
  const sense: number = Math.sign(signed);
  let polygon: [number, number][] = new Array<[number, number]>(subject.length);
  for (let i: number = 0; i < subject.length; ++i) {
    const p = subject[i]!;
    polygon[i] = [p[0], p[1]];
  }
  const bLen: number = boundary.length;
  for (let i: number = 0; i < bLen && polygon.length !== 0; ++i) {
    const a: readonly [number, number] = boundary[i]!;
    const b: readonly [number, number] = boundary[i + 1 === bLen ? 0 : i + 1]!;
    const ax: number = a[0];
    const ay: number = a[1];
    const dx: number = b[0] - ax;
    const dy: number = b[1] - ay;
    const n: number = polygon.length;
    let previous: [number, number] = polygon[n - 1]!;
    const pu: number = dx * (previous[1] - ay);
    const pv: number = dy * (previous[0] - ax);
    let fromDistance: number = sense * (pu - pv);
    if (
      Math.abs(pu) === Infinity ||
      Math.abs(pv) === Infinity ||
      Math.abs(fromDistance) === Infinity
    )
      return refuseGeometry(
        "measurement",
        "The clipping distance or crossing exceeds binary64.",
        { path: `$input.boundary[${i}]`, value: [a, b] },
      );

    let next: [number, number][] | undefined;
    for (let k: number = 0; k < n; ++k) {
      const current: [number, number] = polygon[k]!;
      const cu: number = dx * (current[1] - ay);
      const cv: number = dy * (current[0] - ax);
      const toDistance: number = sense * (cu - cv);
      if (
        Math.abs(cu) === Infinity ||
        Math.abs(cv) === Infinity ||
        Math.abs(toDistance) === Infinity
      )
        return refuseGeometry(
          "measurement",
          "The clipping distance or crossing exceeds binary64.",
          { path: `$input.boundary[${i}]`, value: [a, b] },
        );
      const inside: boolean = toDistance >= 0;
      const fromInside: boolean = fromDistance >= 0;
      if (inside !== fromInside) {
        if (next === undefined) {
          next = k > 0 ? polygon.slice(0, k) : [];
        }
        if (fromDistance !== 0 && toDistance !== 0) {
          // As in prepareMeshClearanceClip, normalize opposite distances before
          // subtracting. An axis-aligned edge fixes one coordinate exactly.
          const scale: number = Math.max(
            Math.abs(fromDistance),
            Math.abs(toDistance),
          );
          const t: number =
            fromDistance / scale / (fromDistance / scale - toDistance / scale);
          const x: number =
            dx === 0 ? ax : interpolate(previous[0], current[0], t);
          const y: number =
            dy === 0 ? ay : interpolate(previous[1], current[1], t);
          // Own edge crossing interpolation can overflow binary64.
          if (Math.abs(x) === Infinity || Math.abs(y) === Infinity)
            return refuseGeometry(
              "measurement",
              "The clipping distance or crossing exceeds binary64.",
              { path: `$input.boundary[${i}]`, value: [a, b] },
            );
          next.push([x, y]);
        }
        if (inside) next.push(current);
      } else if (inside) {
        if (next !== undefined) next.push(current);
      } else if (next === undefined) {
        next = k > 0 ? polygon.slice(0, k) : [];
      }
      previous = current;
      fromDistance = toDistance;
    }
    if (next !== undefined) polygon = next;
  }
  return { success: true, value: polygon };
}
