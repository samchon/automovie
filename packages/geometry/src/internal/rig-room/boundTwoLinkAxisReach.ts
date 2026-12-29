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
    if (!(b >= 0 && b < Infinity && c >= 0 && c < Infinity)) {
      return { status: "unreachable", intervals: [], nearest: null };
    }
    const vx: number = pin.displacement.x;
    const vy: number = pin.displacement.y;
    const vz: number = pin.displacement.z;
    const vNorm: number = hypotBinary64(vx, vy, vz);
    if (!(vNorm >= 0 && vNorm < Infinity)) {
      return { status: "unreachable", intervals: [], nearest: null };
    }
    const a: number = nx * vx + ny * vy + nz * vz;
    const px: number = vx - a * nx;
    const py: number = vy - a * ny;
    const pz: number = vz - a * nz;
    const r: number = hypotBinary64(px, py, pz);
    const outer: number = b + c;
    // Scale-homogeneous rounding bound (no unit-scale `+ 1` floor that erases small links).
    const pad: number = 8 * Number.EPSILON * (outer + vNorm);

    // Outer reach sphere `r <= b + c` (scaled without squaring overflow/underflow).
    const outerHi: number = outer + pad;
    const rLo: number = r > pad ? r - pad : 0;
    if (rLo > outerHi) {
      return { status: "unreachable", intervals: [], nearest: null };
    }
    let outerRad: number = 0;
    if (outerHi > 0) {
      const ratio: number = rLo / outerHi;
      outerRad =
        ratio >= 1 ? 0 : outerHi * Math.sqrt((1 - ratio) * (1 + ratio));
    }
    const pinLo: number = a - outerRad - pad;
    const pinHi: number = a + outerRad + pad;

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

    // Remove strictly open inner reach hole `(a - holeHalf, a + holeHalf)` when `r < |b - c|`.
    const inner: number = Math.abs(b - c);
    const innerLo: number = inner > pad ? inner - pad : 0;
    const rHi: number = r + pad;
    if (innerLo > 0 && rHi < innerLo) {
      const inRatio: number = rHi / innerLo;
      const innerRad: number =
        innerLo * Math.sqrt((1 - inRatio) * (1 + inRatio));
      const holeHalf: number = innerRad > pad ? innerRad - pad : 0;
      if (holeHalf > 0) {
        const holeLo: number = a - holeHalf;
        const holeHi: number = a + holeHalf;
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

  const satisfiesOriginal = (s: number): boolean => {
    if (!(s >= limits.least && s <= limits.most)) return false;
    for (let i: number = 0; i < pins.length; ++i) {
      const pin = pins[i]!;
      const outer: number = pin.firstLength + pin.secondLength;
      const inner: number = Math.abs(pin.firstLength - pin.secondLength);
      const vx: number = pin.displacement.x;
      const vy: number = pin.displacement.y;
      const vz: number = pin.displacement.z;
      const dist: number = hypotBinary64(
        vx - s * nx,
        vy - s * ny,
        vz - s * nz,
      );
      const tol: number =
        32 *
        Number.EPSILON *
        (outer + hypotBinary64(vx, vy, vz) + Math.abs(s));
      if (dist > outer + tol) return false;
      if (inner > 0 && dist < inner - tol) return false;
    }
    return true;
  };

  const clampTo = (
    value: number,
    lo: number,
    hi: number,
  ): number => (value < lo ? lo : value > hi ? hi : value);

  const target: number =
    preferred > -Infinity && preferred < Infinity ? preferred : 0;
  const verifiedIntervals: { readonly least: number; readonly most: number }[] = [];
  let nearest: number | null = null;
  let bestDist: number = Infinity;

  for (let k: number = 0; k < intervals.length; ++k) {
    const iv = intervals[k]!;
    const rep: number =
      iv.least > -Infinity && iv.most < Infinity
        ? iv.least + 0.5 * (iv.most - iv.least)
        : clampTo(target, iv.least, iv.most);
    const clamped: number = clampTo(target, iv.least, iv.most);
    const clampedOk: boolean = satisfiesOriginal(clamped);
    const repOk: boolean = satisfiesOriginal(rep);
    const loOk: boolean = iv.least > -Infinity && satisfiesOriginal(iv.least);
    const hiOk: boolean = iv.most < Infinity && satisfiesOriginal(iv.most);
    if (!clampedOk && !repOk && !loOk && !hiOk) continue;
    verifiedIntervals.push(iv);
    const candidate: number = clampedOk
      ? clamped
      : repOk
        ? rep
        : loOk
          ? iv.least
          : iv.most;
    const dist: number = Math.abs(candidate - target);
    if (dist < bestDist) {
      bestDist = dist;
      nearest = candidate;
    }
  }

  if (verifiedIntervals.length === 0 || nearest === null) {
    return { status: "unreachable", intervals: [], nearest: null };
  }
  return { status: "feasible", intervals: verifiedIntervals, nearest };
}
