import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IBoundAxisReach } from "./IBoundAxisReach";

/**
 * Compute exact outward-rounded feasible root translation shifts `s` along a
 * free unit axis `axis` for simultaneous two-link reach constraints:
 *
 * For each pin with target displacement `v = target - root` and link lengths
 * `(b, c)`, decompose `a = n · v`, `r² = ||v - a n||²`, `U = b + c`, `L = |b - c|`.
 * Exact reach requires `L² <= r² + (a - s)² <= U²`, intersecting
 * `[a - sqrt(U² - r²), a + sqrt(U² - r²)]` with `[limits.least, limits.most]`
 * and removing open inner reach holes `(a - sqrt(L² - r²), a + sqrt(L² - r²))`
 * whenever `r² < L²`.
 */
export function boundTwoLinkAxisReach(
  axis: IAutoMovieVector3,
  limits: { readonly least: number; readonly most: number },
  pins: readonly {
    readonly displacement: IAutoMovieVector3;
    readonly firstLength: number;
    readonly secondLength: number;
  }[],
  preferred: number = 0,
): IBoundAxisReach {
  const axisNorm: number = hypotBinary64(axis.x, axis.y, axis.z);
  if (!(axisNorm > 0 && axisNorm < Infinity)) {
    return { status: "degenerate_axis", intervals: [], nearest: null };
  }
  const nx: number = axis.x / axisNorm;
  const ny: number = axis.y / axisNorm;
  const nz: number = axis.z / axisNorm;

  if (!(limits.least <= limits.most)) {
    return { status: "unreachable", intervals: [], nearest: null };
  }

  let intervals: { readonly least: number; readonly most: number }[] = [
    { least: limits.least, most: limits.most },
  ];

  for (let i: number = 0; i < pins.length; ++i) {
    const pin = pins[i]!;
    const b: number = pin.firstLength;
    const c: number = pin.secondLength;
    if (!(b >= 0 && c >= 0)) {
      return { status: "unreachable", intervals: [], nearest: null };
    }
    const vx: number = pin.displacement.x;
    const vy: number = pin.displacement.y;
    const vz: number = pin.displacement.z;
    const a: number = nx * vx + ny * vy + nz * vz;
    const px: number = vx - a * nx;
    const py: number = vy - a * ny;
    const pz: number = vz - a * nz;
    const r2: number = px * px + py * py + pz * pz;
    const outer: number = b + c;
    const outer2: number = outer * outer;
    const scaleErr: number =
      32 * Number.EPSILON * (outer2 + r2 + a * a + 1);

    // Imaginary outer radius excludes exact reach along this axis.
    if (r2 > outer2 + scaleErr) {
      return { status: "unreachable", intervals: [], nearest: null };
    }
    const outerRad: number = Math.sqrt(Math.max(0, outer2 - r2 + scaleErr));
    const pinLo: number = a - outerRad;
    const pinHi: number = a + outerRad;

    // Intersect existing intervals with `[pinLo, pinHi]`.
    const intersected: { readonly least: number; readonly most: number }[] = [];
    for (let k: number = 0; k < intervals.length; ++k) {
      const iv = intervals[k]!;
      const lo: number = iv.least > pinLo ? iv.least : pinLo;
      const hi: number = iv.most < pinHi ? iv.most : pinHi;
      if (lo <= hi) intersected.push({ least: lo, most: hi });
    }
    intervals = intersected;
    if (intervals.length === 0) {
      return { status: "unreachable", intervals: [], nearest: null };
    }

    // Remove strictly open inner reach hole `(a - innerRad, a + innerRad)` when `r² < |b - c|²`.
    const inner: number = Math.abs(b - c);
    const inner2: number = inner * inner;
    if (inner > 0 && r2 < inner2 - scaleErr) {
      const innerRad: number = Math.sqrt(Math.max(0, inner2 - r2 - scaleErr));
      if (innerRad > 0) {
        const holeLo: number = a - innerRad;
        const holeHi: number = a + innerRad;
        const carved: { readonly least: number; readonly most: number }[] = [];
        for (let k: number = 0; k < intervals.length; ++k) {
          const iv = intervals[k]!;
          if (iv.most <= holeLo || iv.least >= holeHi) {
            carved.push(iv);
            continue;
          }
          if (iv.least <= holeLo) carved.push({ least: iv.least, most: holeLo });
          if (iv.most >= holeHi) carved.push({ least: holeHi, most: iv.most });
        }
        intervals = carved;
        if (intervals.length === 0) {
          return { status: "unreachable", intervals: [], nearest: null };
        }
      }
    }
  }

  let nearest: number = intervals[0]!.least;
  let bestDist: number = Infinity;
  for (let k: number = 0; k < intervals.length; ++k) {
    const iv = intervals[k]!;
    const clamped: number =
      preferred < iv.least
        ? iv.least
        : preferred > iv.most
          ? iv.most
          : preferred;
    const dist: number = Math.abs(clamped - preferred);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = clamped;
    }
  }
  return { status: "feasible", intervals, nearest };
}
