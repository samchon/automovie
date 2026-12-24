import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import * as AutoMovieGeometrySegmentGeometryOperations from "../../operations/AutoMovieGeometrySegmentGeometryOperations";

type IPreparedClosestSegment = AutoMovieGeometrySegmentGeometryOperations.IPreparedClosestSegment;
const closestPreparedSegmentPoints = AutoMovieGeometrySegmentGeometryOperations.closestPreparedSegmentPoints;
const preparePointSegmentLength = AutoMovieGeometrySegmentGeometryOperations.preparePointSegmentLength;
const prepareClosestSegment = AutoMovieGeometrySegmentGeometryOperations.prepareClosestSegment;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/*
 * Prepare the triangle's geometry for exact distance reads from segments.
 */
export function prepareSegmentTriangleDistance(
  triangle: IAutoMovieVector3[],
): (segment: IPreparedClosestSegment, end: IAutoMovieVector3) => number {
  const [p, q, r]: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] =
    triangle as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  const edgePQ = prepareClosestSegment(p, q);
  const edgeQR = prepareClosestSegment(q, r);
  const edgeRP = prepareClosestSegment(r, p);
  const pq: IAutoMovieVector3 = edgePQ.span;
  const qr: IAutoMovieVector3 = edgeQR.span;
  const rp: IAutoMovieVector3 = edgeRP.span;
  const n: IAutoMovieVector3 = cross(pq, subtract(r, p));
  const area: number = dot(n, n);
  const normalLength: number = Math.sqrt(area);
  const distancePQ: (point: IAutoMovieVector3) => number =
    preparePointSegmentLength(p, q);
  const distanceQR: (point: IAutoMovieVector3) => number =
    preparePointSegmentLength(q, r);
  const distanceRP: (point: IAutoMovieVector3) => number =
    preparePointSegmentLength(r, p);
  function inside(x: IAutoMovieVector3): boolean {
    return (
      dot(
        cross(pq, subtract(x, p)),
        n,
      ) >= 0 &&
      dot(
        cross(qr, subtract(x, q)),
        n,
      ) >= 0 &&
      dot(
        cross(rp, subtract(x, r)),
        n,
      ) >= 0
    );
  }
  function pointDistance(x: IAutoMovieVector3): number {
    if (area > 0) {
      const height: number =
        dot(subtract(x, p), n) / area;
      const foot: IAutoMovieVector3 = subtract(x, scale(n, height));
      if (inside(foot)) return Math.abs(height) * normalLength;
    }
    return Math.min(distancePQ(x), distanceQR(x), distanceRP(x));
  }
  return (segment: IPreparedClosestSegment, b: IAutoMovieVector3): number => {
    const a: IAutoMovieVector3 = segment.start;
    const da: number = dot(subtract(a, p), n);
    const db: number = dot(subtract(b, p), n);
    // The segment pierces the triangle's plane inside the triangle.
    if (area > 0 && da * db <= 0 && da !== db) {
      const hit: IAutoMovieVector3 = add(
        a,
        scale(segment.span, da / (da - db)),
      );
      if (inside(hit)) return 0;
    }
    return Math.min(
      pointDistance(a),
      pointDistance(b),
      closestPreparedSegmentPoints(segment, edgePQ).distance,
      closestPreparedSegmentPoints(segment, edgeQR).distance,
      closestPreparedSegmentPoints(segment, edgeRP).distance,
    );
  };
}
