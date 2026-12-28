import type { IAutoMovieVector3 } from "@automovie/interface";

import * as AutoMovieGeometrySegmentGeometryOperations from "../../operations/AutoMovieGeometrySegmentGeometryOperations";

type IPreparedClosestSegment = AutoMovieGeometrySegmentGeometryOperations.IPreparedClosestSegment;
const closestPreparedSegmentPoints = AutoMovieGeometrySegmentGeometryOperations.closestPreparedSegmentPoints;
const preparePointSegmentLength = AutoMovieGeometrySegmentGeometryOperations.preparePointSegmentLength;
const prepareClosestSegment = AutoMovieGeometrySegmentGeometryOperations.prepareClosestSegment;

/*
 * Prepare the triangle's geometry for exact distance reads from segments.
 */
export function prepareSegmentTriangleDistance(
  triangle: IAutoMovieVector3[],
): (segment: IPreparedClosestSegment, end: IAutoMovieVector3) => number {
  const [p, q, r]: [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] =
    triangle as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  const px: number = p.x;
  const py: number = p.y;
  const pz: number = p.z;
  const qx: number = q.x;
  const qy: number = q.y;
  const qz: number = q.z;
  const rx: number = r.x;
  const ry: number = r.y;
  const rz: number = r.z;
  const edgePQ = prepareClosestSegment(p, q);
  const edgeQR = prepareClosestSegment(q, r);
  const edgeRP = prepareClosestSegment(r, p);
  const pqx: number = edgePQ.span.x;
  const pqy: number = edgePQ.span.y;
  const pqz: number = edgePQ.span.z;
  const qrx: number = edgeQR.span.x;
  const qry: number = edgeQR.span.y;
  const qrz: number = edgeQR.span.z;
  const rpx: number = edgeRP.span.x;
  const rpy: number = edgeRP.span.y;
  const rpz: number = edgeRP.span.z;
  const prx: number = rx - px;
  const pry: number = ry - py;
  const prz: number = rz - pz;
  const nx: number = pqy * prz - pqz * pry;
  const ny: number = pqz * prx - pqx * prz;
  const nz: number = pqx * pry - pqy * prx;
  const area: number = nx * nx + ny * ny + nz * nz;
  const normalLength: number = Math.sqrt(area);
  const distancePQ: (point: IAutoMovieVector3) => number =
    preparePointSegmentLength(p, q);
  const distanceQR: (point: IAutoMovieVector3) => number =
    preparePointSegmentLength(q, r);
  const distanceRP: (point: IAutoMovieVector3) => number =
    preparePointSegmentLength(r, p);

  function inside(xx: number, xy: number, xz: number): boolean {
    const dpx: number = xx - px;
    const dpy: number = xy - py;
    const dpz: number = xz - pz;
    if (
      (pqy * dpz - pqz * dpy) * nx +
        (pqz * dpx - pqx * dpz) * ny +
        (pqx * dpy - pqy * dpx) * nz <
      0
    ) {
      return false;
    }
    const dqx: number = xx - qx;
    const dqy: number = xy - qy;
    const dqz: number = xz - qz;
    if (
      (qry * dqz - qrz * dqy) * nx +
        (qrz * dqx - qrx * dqz) * ny +
        (qrx * dqy - qry * dqx) * nz <
      0
    ) {
      return false;
    }
    const drx: number = xx - rx;
    const dry: number = xy - ry;
    const drz: number = xz - rz;
    return (
      (rpy * drz - rpz * dry) * nx +
        (rpz * drx - rpx * drz) * ny +
        (rpx * dry - rpy * drx) * nz >=
      0
    );
  }

  function pointDistance(x: IAutoMovieVector3): number {
    if (area > 0) {
      const height: number =
        ((x.x - px) * nx + (x.y - py) * ny + (x.z - pz) * nz) / area;
      if (inside(x.x - nx * height, x.y - ny * height, x.z - nz * height))
        return Math.abs(height) * normalLength;
    }
    const d0: number = distancePQ(x);
    const d1: number = distanceQR(x);
    const d2: number = distanceRP(x);
    return d0 < d1 ? (d0 < d2 ? d0 : d2) : d1 < d2 ? d1 : d2;
  }

  return (segment: IPreparedClosestSegment, b: IAutoMovieVector3): number => {
    const a: IAutoMovieVector3 = segment.start;
    const da: number = (a.x - px) * nx + (a.y - py) * ny + (a.z - pz) * nz;
    const db: number = (b.x - px) * nx + (b.y - py) * ny + (b.z - pz) * nz;
    // The segment pierces the triangle's plane inside the triangle.
    if (area > 0 && da * db <= 0 && da !== db) {
      const share: number = da / (da - db);
      if (
        inside(
          a.x + segment.span.x * share,
          a.y + segment.span.y * share,
          a.z + segment.span.z * share,
        )
      ) {
        return 0;
      }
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
