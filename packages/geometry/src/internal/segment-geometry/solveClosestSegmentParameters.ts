import type { IAutoMovieVector3 } from "@automovie/interface";

import { highWord } from "../binary64/binary64Operations/highWord";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import type { IClosestSegmentParameters } from "./IClosestSegmentParameters";
import type { IPreparedClosestSegment } from "./IPreparedClosestSegment";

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
  const largest: number = Math.max(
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
  if (largest === Infinity)
    throw new Error("Segment proximity coordinates or differences overflow.");
  if (largest === 0) return null;
  // Divide by the leading power of two so normal ratios keep their bits.
  // With a subnormal maximum, division by 2^-1022 puts the largest ratio
  // in [2^-52, 1). Otherwise it lies in [1, 2).
  const exponent: number = (highWord(largest) >>> 20) - 1023;
  const scale: number = powerOfTwo(Math.max(-1022, exponent));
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
  const E: number = vx * vx + vy * vy + vz * vz;
  if (
    (A === 0 && (rawUx !== 0 || rawUy !== 0 || rawUz !== 0)) ||
    (E === 0 && (rawVx !== 0 || rawVy !== 0 || rawVz !== 0))
  )
    throw new Error(
      "Segment proximity cannot represent a nonzero scaled span.",
    );
  if (A === 0 && E === 0) return { s: 0, t: 0 };

  // Evaluate candidate pairs in-place with zero intermediate allocations;
  // shortest residual wins, breaking ties toward lower s, then lower t.
  let bestS: number = 0;
  let bestT: number = 0;
  let bestDist: number = hypotBinary64(rx, ry, rz);

  const B: number = A > 0 && E > 0 ? ux * vx + uy * vy + uz * vz : 0;
  const C: number = A > 0 ? ux * rx + uy * ry + uz * rz : 0;
  const F: number = E > 0 ? vx * rx + vy * ry + vz * rz : 0;
  const t0: number = E > 0 ? clampUnitInterval(F / E) : 0;
  const s0: number = A > 0 ? clampUnitInterval(-C / A) : 0;
  if (E > 0) {
    // At s = 0 the origin wins ties. At s = 1 the existing minimum wins ties.
    if (t0 > 0) {
      const d0: number = hypotBinary64(
        rx - vx * t0,
        ry - vy * t0,
        rz - vz * t0,
      );
      if (d0 < bestDist) {
        bestT = t0;
        bestDist = d0;
      }
    }
    // Both boundaries of a collapsed first segment give the same projection.
    if (A === 0) return { s: 0, t: bestT };
    const t1: number = B === 0 ? t0 : clampUnitInterval((F + B) / E);
    const d1: number = hypotBinary64(
      rx + ux - vx * t1,
      ry + uy - vy * t1,
      rz + uz - vz * t1,
    );
    if (d1 < bestDist) {
      bestS = 1;
      bestT = t1;
      bestDist = d1;
    }
  }
  if (s0 > 0) {
    const d2: number = hypotBinary64(
      rx + ux * s0,
      ry + uy * s0,
      rz + uz * s0,
    );
    if (
      d2 < bestDist ||
      (d2 === bestDist && (s0 < bestS || (s0 === bestS && bestT > 0)))
    ) {
      bestS = s0;
      bestT = 0;
      bestDist = d2;
    }
  }
  if (E === 0) return { s: bestS, t: 0 };
  const s1: number = B === 0 ? s0 : clampUnitInterval((B - C) / A);
  const d3: number = hypotBinary64(
    rx + ux * s1 - vx,
    ry + uy * s1 - vy,
    rz + uz * s1 - vz,
  );
  if (d3 < bestDist || (d3 === bestDist && s1 < bestS)) {
    bestS = s1;
    bestT = 1;
    bestDist = d3;
  }
  if (B === 0) {
    // A clamped stationary pair on the boundary was already measured.
    if (s0 === 0 || s0 === 1 || t0 === 0 || t0 === 1)
      return { s: bestS, t: bestT };
    const dc: number = hypotBinary64(
      rx + ux * s0 - vx * t0,
      ry + uy * s0 - vy * t0,
      rz + uz * s0 - vz * t0,
    );
    if (
      dc < bestDist ||
      (dc === bestDist && (s0 < bestS || (s0 === bestS && t0 < bestT)))
    ) {
      bestS = s0;
      bestT = t0;
    }
  } else {
    const firstT: number = C / B;
    const lastT: number = (C + A) / B;
    const low: number = Math.max(0, Math.min(firstT, lastT));
    const high: number = Math.min(1, Math.max(firstT, lastT));
    if (low <= high) {
      const firstS: number = clampUnitInterval((B * low - C) / A);
      const lastS: number = clampUnitInterval((B * high - C) / A);
      const qx: number = rx + ux * firstS - vx * low;
      const qy: number = ry + uy * firstS - vy * low;
      const qz: number = rz + uz * firstS - vz * low;
      const ds: number = lastS - firstS;
      const dt: number = high - low;
      const dx: number = ux * ds - vx * dt;
      const dy: number = uy * ds - vy * dt;
      const dz: number = uz * ds - vz * dt;
      const length: number = hypotBinary64(dx, dy, dz);
      if (length > 0) {
        const ex: number = dx / length;
        const ey: number = dy / length;
        const ez: number = dz / length;
        const fraction: number = clampUnitInterval(
          -(qx * ex + qy * ey + qz * ez) / length,
        );
        const sc: number = firstS + fraction * ds;
        const tc: number = low + fraction * dt;
        const dc: number = hypotBinary64(
          rx + ux * sc - vx * tc,
          ry + uy * sc - vy * tc,
          rz + uz * sc - vz * tc,
        );
        if (
          dc < bestDist ||
          (dc === bestDist && (sc < bestS || (sc === bestS && tc < bestT)))
        ) {
          bestS = sc;
          bestT = tc;
        }
      }
    }
  }
  return { s: bestS, t: bestT };
}
