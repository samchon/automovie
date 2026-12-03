import type {
  IAutoMovieClosestSegmentPoints,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import { AutoMovieEngineMath } from "../AutoMovieEngineMath";

/*
 * The closest pair's parameters along the two segments, or null when every
 * difference is zero, so the segments are one point.
 */
export function solveClosestSegmentParameters(
  first: solveClosestSegmentParameters.IPreparedClosestSegment,
  second: solveClosestSegmentParameters.IPreparedClosestSegment,
): IClosestSegmentParameters | null {
  const { start: a, span: u }: solveClosestSegmentParameters.IPreparedClosestSegment = first;
  const { start: c, span: v }: solveClosestSegmentParameters.IPreparedClosestSegment = second;
  const { x: rawUx, y: rawUy, z: rawUz }: IAutoMovieVector3 = u;
  const { x: rawVx, y: rawVy, z: rawVz }: IAutoMovieVector3 = v;
  const rawRx: number = a.x - c.x;
  const rawRy: number = a.y - c.y;
  const rawRz: number = a.z - c.z;
  const scale: number = Math.max(
    Math.abs(rawUx),
    Math.abs(rawUy),
    Math.abs(rawUz),
    Math.abs(rawVx),
    Math.abs(rawVy),
    Math.abs(rawVz),
    Math.abs(rawRx),
    Math.abs(rawRy),
    Math.abs(rawRz),
  );
  // The differences also determine the scale. Inspect them separately only
  // when a NaN could hide an overflow in another component.
  if (
    scale === Infinity ||
    (Number.isNaN(scale) &&
      [rawUx, rawUy, rawUz, rawVx, rawVy, rawVz, rawRx, rawRy, rawRz].some(
        AutoMovieEngineMath.overflowsBinary64,
      ))
  )
    throw new Error("Segment proximity coordinates or differences overflow.");
  if (scale === 0) return null;
  const ux: number = rawUx / scale;
  const uy: number = rawUy / scale;
  const uz: number = rawUz / scale;
  const vx: number = rawVx / scale;
  const vy: number = rawVy / scale;
  const vz: number = rawVz / scale;
  const rx: number = rawRx / scale;
  const ry: number = rawRy / scale;
  const rz: number = rawRz / scale;
  const A: number = ux * ux + uy * uy + uz * uz,
    B: number = ux * vx + uy * vy + uz * vz,
    E: number = vx * vx + vy * vy + vz * vz;
  const C: number = ux * rx + uy * ry + uz * rz,
    F: number = vx * rx + vy * ry + vz * rz;
  if (
    (A === 0 && Math.hypot(rawUx, rawUy, rawUz) > 0) ||
    (E === 0 && Math.hypot(rawVx, rawVy, rawVz) > 0)
  )
    throw new Error(
      "Segment proximity cannot represent a nonzero scaled span.",
    );
  // Parameter pairs in the order they compete, the start pair first.
  const offers: IClosestSegmentParameters[] = [{ s: 0, t: 0 }];
  if (A > 0 || E > 0) {
    if (E > 0) {
      offers.push({ s: 0, t: AutoMovieEngineMath.clampUnitInterval(F / E) });
      offers.push({
        s: 1,
        t: AutoMovieEngineMath.clampUnitInterval((F + B) / E),
      });
    }
    if (A > 0) {
      offers.push({ s: AutoMovieEngineMath.clampUnitInterval(-C / A), t: 0 });
      offers.push({
        s: AutoMovieEngineMath.clampUnitInterval((B - C) / A),
        t: 1,
      });
    }
    if (A > 0 && E > 0) {
      if (B === 0)
        offers.push({
          s: AutoMovieEngineMath.clampUnitInterval(-C / A),
          t: AutoMovieEngineMath.clampUnitInterval(F / E),
        });
      else {
        const first: number = C / B,
          last: number = (C + A) / B;
        const low: number = Math.max(0, Math.min(first, last));
        const high: number = Math.min(1, Math.max(first, last));
        if (low <= high) {
          const s0: number = AutoMovieEngineMath.clampUnitInterval(
            (B * low - C) / A,
          );
          const s1: number = AutoMovieEngineMath.clampUnitInterval(
            (B * high - C) / A,
          );
          const qx: number = rx + ux * s0 - vx * low;
          const qy: number = ry + uy * s0 - vy * low;
          const qz: number = rz + uz * s0 - vz * low;
          const ds: number = s1 - s0;
          const dt: number = high - low;
          const dx: number = ux * ds - vx * dt;
          const dy: number = uy * ds - vy * dt;
          const dz: number = uz * ds - vz * dt;
          const length: number = Math.hypot(dx, dy, dz);
          if (length > 0) {
            const ex: number = dx / length;
            const ey: number = dy / length;
            const ez: number = dz / length;
            const fraction: number = AutoMovieEngineMath.clampUnitInterval(
              -(qx * ex + qy * ey + qz * ez) / length,
            );
            offers.push({
              s: s0 + fraction * (s1 - s0),
              t: low + fraction * (high - low),
            });
          }
        }
      }
    }
  }
  // The shortest residual wins, then the lower first and second parameter.
  return offers.reduce(
    (
      best: IOffer,
      { s, t }: IClosestSegmentParameters,
      index: number,
    ): IOffer => {
      const distance: number = Math.hypot(
        rx + ux * s - vx * t,
        ry + uy * s - vy * t,
        rz + uz * s - vz * t,
      );
      return index === 0 ||
        distance < best.distance ||
        (distance === best.distance &&
          (s < best.s || (s === best.s && t < best.t)))
        ? { s, t, distance }
        : best;
    },
    { s: 0, t: 0, distance: 0 },
  );
}

export namespace solveClosestSegmentParameters {
  /* A segment's raw span, with its start borrowed from the caller. */
  export interface IPreparedClosestSegment {
    start: IAutoMovieVector3;
    span: IAutoMovieVector3;
  }

  /* Subtract the endpoints now; admission still belongs to the pair read. */
  export function prepareClosestSegment(
    start: IAutoMovieVector3,
    end: IAutoMovieVector3,
  ): solveClosestSegmentParameters.IPreparedClosestSegment {
    return {
      start,
      span: { x: end.x - start.x, y: end.y - start.y, z: end.z - start.z },
    };
  }

  /* Read the closest witnesses and distance using the shared parameter solve. */
  export function closestPreparedSegmentPoints(
    first: solveClosestSegmentParameters.IPreparedClosestSegment,
    second: solveClosestSegmentParameters.IPreparedClosestSegment,
  ): IAutoMovieClosestSegmentPoints {
    const along: IClosestSegmentParameters | null =
      solveClosestSegmentParameters(first, second);
    const { start: a, span: u }: solveClosestSegmentParameters.IPreparedClosestSegment = first;
    const { start: c, span: v }: solveClosestSegmentParameters.IPreparedClosestSegment = second;
    if (along === null)
      return { pointA: { ...a }, pointB: { ...c }, distance: 0 };
    const { s, t }: IClosestSegmentParameters = along;
    const pointA: IAutoMovieVector3 = {
      x: a.x + u.x * s,
      y: a.y + u.y * s,
      z: a.z + u.z * s,
    };
    const pointB: IAutoMovieVector3 = {
      x: c.x + v.x * t,
      y: c.y + v.y * t,
      z: c.z + v.z * t,
    };
    const distance: number = residualDistance(
      pointA.x - pointB.x,
      pointA.y - pointB.y,
      pointA.z - pointB.z,
    );
    return { pointA, pointB, distance };
  }

  /** Read the finite metre norm of the same reconstructed witness difference. */
  export function residualDistance(x: number, y: number, z: number): number {
    const distance: number = Math.hypot(x, y, z);
    if (AutoMovieEngineMath.overflowsBinary64(distance))
      throw new Error(
        "Segment proximity cannot represent its witness distance.",
      );
    return distance;
  }
}

/*
 * A competing parameter pair and its scaled residual length.
 */
interface IOffer extends IClosestSegmentParameters {
  distance: number;
}
