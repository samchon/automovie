import type { IAutoMovieVector3 } from "@automovie/interface";

import { powBinary64 } from "../binary64/binary64Operations";
import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";

const SAFE_SQ_MIN: number = powBinary64(2, -900);

/**
 * Solve the closest pair's parameters along two segments.
 *
 * Null when every difference is zero, so both segments are one point. Throws
 * when a coordinate or difference overflows, or a nonzero span vanishes after
 * scaling. Ties go to the lower first, then second, parameter.
 */
export function solveClosestSegmentParameters(
  first: IPreparedClosestSegment,
  second: IPreparedClosestSegment,
): IClosestSegmentParameters | null {
  const { start: a, span: u }: IPreparedClosestSegment = first;
  const { start: c, span: v }: IPreparedClosestSegment = second;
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
  // The differences also determine the scale, so one test covers both.
  if (scale === Infinity)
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
  const A: number = ux * ux + uy * uy + uz * uz;
  const B: number = ux * vx + uy * vy + uz * vz;
  const E: number = vx * vx + vy * vy + vz * vz;
  const C: number = ux * rx + uy * ry + uz * rz;
  const F: number = vx * rx + vy * ry + vz * rz;
  if (
    (A === 0 && (rawUx !== 0 || rawUy !== 0 || rawUz !== 0)) ||
    (E === 0 && (rawVx !== 0 || rawVy !== 0 || rawVz !== 0))
  )
    throw new Error(
      "Segment proximity cannot represent a nonzero scaled span.",
    );

  // Evaluate candidate pairs in-place with zero intermediate allocations;
  // shortest residual wins, breaking ties toward lower s, then lower t.
  let bestS: number = 0;
  let bestT: number = 0;
  let bestDist: number = residualNorm(rx, ry, rz);

  if (A > 0 || E > 0) {
    if (E > 0) {
      const t0: number = clampUnitInterval(F / E);
      const d0: number = residualNorm(rx - vx * t0, ry - vy * t0, rz - vz * t0);
      if (
        d0 < bestDist ||
        (d0 === bestDist &&
        (0 < bestS ||
        (0 === bestS &&
        t0 < bestT)))
      ) {
        bestS = 0;
        bestT = t0;
        bestDist = d0;
      }
      const t1: number = clampUnitInterval((F + B) / E);
      const d1: number = residualNorm(
        rx + ux - vx * t1,
        ry + uy - vy * t1,
        rz + uz - vz * t1,
      );
      if (
        d1 < bestDist ||
        (d1 === bestDist &&
        (1 < bestS ||
        (1 === bestS &&
        t1 < bestT)))
      ) {
        bestS = 1;
        bestT = t1;
        bestDist = d1;
      }
    }
    if (A > 0) {
      const s0: number = clampUnitInterval(-C / A);
      const d2: number = residualNorm(rx + ux * s0, ry + uy * s0, rz + uz * s0);
      if (
        d2 < bestDist ||
        (d2 === bestDist &&
        (s0 < bestS ||
        (s0 === bestS &&
        0 < bestT)))
      ) {
        bestS = s0;
        bestT = 0;
        bestDist = d2;
      }
      const s1: number = clampUnitInterval((B - C) / A);
      const d3: number = residualNorm(
        rx + ux * s1 - vx,
        ry + uy * s1 - vy,
        rz + uz * s1 - vz,
      );
      if (
        d3 < bestDist ||
        (d3 === bestDist &&
        (s1 < bestS ||
        (s1 === bestS &&
        1 < bestT)))
      ) {
        bestS = s1;
        bestT = 1;
        bestDist = d3;
      }
    }
    if (A > 0 && E > 0) {
      if (B === 0) {
        const sc: number = clampUnitInterval(-C / A);
        const tc: number = clampUnitInterval(F / E);
        const dc: number = residualNorm(
          rx + ux * sc - vx * tc,
          ry + uy * sc - vy * tc,
          rz + uz * sc - vz * tc,
        );
        if (
          dc < bestDist ||
          (dc === bestDist &&
          (sc < bestS ||
          (sc === bestS &&
          tc < bestT)))
        ) {
          bestS = sc;
          bestT = tc;
          bestDist = dc;
        }
      } else {
        const firstT: number = C / B;
        const lastT: number = (C + A) / B;
        const low: number = Math.max(0, Math.min(firstT, lastT));
        const high: number = Math.min(1, Math.max(firstT, lastT));
        if (low <= high) {
          const s0: number = clampUnitInterval((B * low - C) / A);
          const s1: number = clampUnitInterval((B * high - C) / A);
          const qx: number = rx + ux * s0 - vx * low;
          const qy: number = ry + uy * s0 - vy * low;
          const qz: number = rz + uz * s0 - vz * low;
          const ds: number = s1 - s0;
          const dt: number = high - low;
          const dx: number = ux * ds - vx * dt;
          const dy: number = uy * ds - vy * dt;
          const dz: number = uz * ds - vz * dt;
          const length: number = residualNorm(dx, dy, dz);
          if (length > 0) {
            const ex: number = dx / length;
            const ey: number = dy / length;
            const ez: number = dz / length;
            const fraction: number = clampUnitInterval(
              -(qx * ex + qy * ey + qz * ez) / length,
            );
            const sc: number = s0 + fraction * ds;
            const tc: number = low + fraction * dt;
            const dc: number = residualNorm(
              rx + ux * sc - vx * tc,
              ry + uy * sc - vy * tc,
              rz + uz * sc - vz * tc,
            );
            if (
              dc < bestDist ||
              (dc === bestDist &&
              (sc < bestS ||
              (sc === bestS &&
              tc < bestT)))
            ) {
              bestS = sc;
              bestT = tc;
              bestDist = dc;
            }
          }
        }
      }
    }
  }
  return { s: bestS, t: bestT };
}

function residualNorm(x: number, y: number, z: number): number {
  const sq: number = x * x + y * y + z * z;
  return sq >= SAFE_SQ_MIN ? Math.sqrt(sq) : Math.hypot(x, y, z);
}
