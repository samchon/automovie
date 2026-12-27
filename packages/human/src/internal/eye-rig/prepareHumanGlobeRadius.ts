import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanGlobeRadius } from "./IHumanGlobeRadius";
import type { IHumanGlobeRadiusBound } from "./IHumanGlobeRadiusBound";

/**
 * Prepare the radius of a globe along a direction from its centre.
 *
 * The globe is lofted about its gaze axis, local +X, so its surface is the
 * revolution of the meridian its rings trace in `(x, sqrt(y^2 + z^2))`; a ray
 * from the centre meets that meridian once, the globe being star-shaped about
 * its centre. The meridian's points are the distinct rings, ordered by their
 * angle from the axis, and a direction's radius is where its ray crosses the
 * segment spanning that angle.
 *
 * @param positions The globe's vertices about its centre, local frame, metres.
 * @returns The radius, metres, along the direction `(x, y, z)` of any length
 *   in the globe's local frame.
 */
export function prepareHumanGlobeRadius(
  positions: ArrayLike<number>,
): IHumanGlobeRadius {
  const rings: Map<string, [number, number]> = new Map();
  for (let v: number = 0; v < positions.length; v += 3) {
    const x: number = positions[v]!;
    const rho: number = AutoMovieGeometryMath.hypot(
      positions[v + 1]!,
      positions[v + 2]!,
    );
    rings.set(`${Math.round(x * 1e8)},${Math.round(rho * 1e8)}`, [x, rho]);
  }
  const meridian: [number, number, number][] = [...rings.values()]
    .map(([x, rho]: [number, number]): [number, number, number] => [
      AutoMovieGeometryMath.atan2(rho, x),
      x,
      rho,
    ])
    .sort((a, b): number => a[0] - b[0]);
  if (meridian.length < 2)
    throw new Error("prepareHumanGlobeRadius: the globe has fewer than two rings");
  const segCount: number = meridian.length - 1;
  const angles: Float64Array = Float64Array.from(
    meridian,
    (p: [number, number, number]): number => p[0],
  );
  const segNegDr: Float64Array = new Float64Array(segCount);
  const segNegDx: Float64Array = new Float64Array(segCount);
  const segNum: Float64Array = new Float64Array(segCount);
  const segFallback: Float64Array = new Float64Array(segCount);
  const segMaxR: Float64Array = new Float64Array(segCount);
  let meridianMaxR: number = 0;
  for (let i: number = 0; i < segCount; ++i) {
    const [, x0, r0]: [number, number, number] = meridian[i]!;
    const [, x1, r1]: [number, number, number] = meridian[i + 1]!;
    const negDr: number = -(r1 - r0);
    const negDx: number = -(x1 - x0);
    segNegDr[i] = negDr;
    segNegDx[i] = negDx;
    segNum[i] = x0 * negDr - r0 * negDx;
    const rad0: number = AutoMovieGeometryMath.hypot(x0, r0);
    const rad1: number = AutoMovieGeometryMath.hypot(x1, r1);
    segFallback[i] = rad0;
    const sm: number = rad0 > rad1 ? rad0 : rad1;
    segMaxR[i] = sm;
    if (sm > meridianMaxR) meridianMaxR = sm;
  }
  const lastAngleIndex: number = angles.length - 1;
  const firstAngle: number = angles[0]!;
  const lastAngle: number = angles[lastAngleIndex]!;
  const closedMeridian: boolean =
    firstAngle === 0 && lastAngle === Math.PI;
  let lastLo: number = 0;
  function radius(x: number, y: number, z: number): number {
    const rho: number = AutoMovieGeometryMath.hypot(y, z);
    const length: number = AutoMovieGeometryMath.hypot(x, rho);
    const a: number = AutoMovieGeometryMath.atan2(rho, x);
    // The segment whose end angles bracket `a`, clamped to the meridian.
    let lo: number;
    if (a <= firstAngle) {
      lo = 0;
    } else if (a >= lastAngle) {
      lo = lastAngleIndex - 1;
    } else if (a >= angles[lastLo]! && a < angles[lastLo + 1]!) {
      lo = lastLo;
    } else {
      lo = 0;
      let hi: number = lastAngleIndex;
      while (hi - lo > 1) {
        const mid: number = (lo + hi) >> 1;
        if (angles[mid]! <= a) lo = mid;
        else hi = mid;
      }
      lastLo = lo;
    }
    // The ray t (ux, ur) meets p0 + s (p1 - p0): solve the 2x2 system.
    const ux: number = x / length;
    const ur: number = rho / length;
    const det: number = ux * segNegDr[lo]! - ur * segNegDx[lo]!;
    return Math.abs(det) < 1e-18 ? segFallback[lo]! : segNum[lo]! / det;
  }
  function radiusAt(angle: number, segment: number): number {
    const det: number =
      AutoMovieGeometryMath.cos(angle) * segNegDr[segment]! -
        AutoMovieGeometryMath.sin(angle) * segNegDx[segment]!;
    return Math.abs(det) < 1e-18 ? segMaxR[segment]! : segNum[segment]! / det;
  }
  const bound: IHumanGlobeRadiusBound = {
    maxRadius: closedMeridian ? meridianMaxR : Infinity,
    maxAlongSegment(
      px: number,
      py: number,
      pz: number,
      qx: number,
      qy: number,
      qz: number,
    ): number {
      // Chord directions trace the shorter great-circle arc. The angular
      // distances to both ends sum to alpha. Adding the two triangle
      // inequalities for the polar angle gives the interval below.
      // atan2 retains the small separation of nearly parallel directions.
      const cross: number = AutoMovieGeometryMath.hypot(
        py * qz - pz * qy,
        pz * qx - px * qz,
        px * qy - py * qx,
      );
      const dot: number = px * qx + py * qy + pz * qz;
      if (dot <= 0) return closedMeridian ? meridianMaxR : Infinity;
      const alpha: number = AutoMovieGeometryMath.atan2(cross, dot);
      const aP: number = AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(py, pz), px);
      const aQ: number = AutoMovieGeometryMath.atan2(AutoMovieGeometryMath.hypot(qy, qz), qx);
      // Pad outwards by a picoradian. Extrapolated segments have no
      // endpoint bound. On an interpolated segment the norm is convex.
      const aLo: number = Math.max(0, 0.5 * (aP + aQ - alpha) - 1e-12);
      const aHi: number = Math.min(Math.PI, 0.5 * (aP + aQ + alpha) + 1e-12);
      if (aLo < firstAngle || aHi > lastAngle) return Infinity;
      let lo: number = 0;
      let hi: number = lastAngleIndex;
      while (hi - lo > 1) {
        const mid: number = (lo + hi) >> 1;
        if (angles[mid]! <= aLo) lo = mid;
        else hi = mid;
      }
      // The largest norm lies at an end of the interval or at a ring inside.
      let best: number = radiusAt(aLo, lo);
      while (lo + 1 < segCount && angles[lo + 1]! <= aHi) {
        ++lo;
        if (segFallback[lo]! > best) best = segFallback[lo]!;
      }
      return Math.max(best, radiusAt(aHi, lo));
    },
  };
  return Object.assign(radius, { bound });
}
