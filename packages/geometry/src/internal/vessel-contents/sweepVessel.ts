import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselSweep } from "./IVesselSweep";

/**
 * Sweep a level plane once up through a vessel and write the volume below it at each corner.
 *
 * Between two neighbouring levels the volume is a cubic of the height, whose coefficients change only
 * where a triangle begins, turns or ends. Heights count from `low` in shares of `span`.
 *
 * The coefficients of a triangle grow with the inverse square of the gaps between its corners, and they
 * cancel once it has ended. A floor that is level but for rounding would therefore wipe out all others.
 * Corners less than `MERGED` of the span apart share one level, which bounds every coefficient. The volumes
 * miss by as much, so they only show where to look for a height.
 *
 * @param into Its heights are given, and the rest is written.
 * @param low Least of the heights, metres.
 * @param span Greatest of the heights less the least, metres, above 0.
 * @returns How many distinct levels there are.
 */
export function sweepVessel(
  { corners, areas }: IVesselFaces,
  normal: IAutoMovieVector3,
  into: IVesselSweep,
  low: number,
  span: number,
): number {
  const { heights, levels, ranks, shown, reached, changes, cubics } = into;
  const vertCount: number = heights.length;
  const triCount: number = shown.length;
  // The levels are a prefix of the sorted heights, so both share one buffer.
  levels.set(heights);
  levels.sort();
  const least: number = MERGED * span;
  let count: number = 0;
  for (let i: number = 0; i < vertCount; ++i) {
    const h: number = levels[i]!;
    if (count === 0 || h - levels[count - 1]! > least) levels[count++] = h;
  }

  // Each corner has the last level that is not above it.
  for (let v: number = 0; v < vertCount; ++v) {
    const h: number = heights[v]!;
    let lo: number = 0;
    let hi: number = count - 1;
    while (lo < hi) {
      const mid: number = (lo + hi + 1) >> 1;
      if (levels[mid]! <= h) lo = mid;
      else hi = mid - 1;
    }
    ranks[v] = lo;
  }

  const invSpan: number = 1 / span;
  const first: number = vertCount;
  const second: number = 2 * vertCount;
  const third: number = 3 * vertCount;
  changes.fill(0);
  for (let t: number = 0; t < triCount; ++t) {
    const area: number =
      normal.x * areas[3 * t]! +
      normal.y * areas[3 * t + 1]! +
      normal.z * areas[3 * t + 2]!;
    shown[t] = area;
    if (area === 0) continue;
    let r0: number = ranks[corners[3 * t]!]!;
    let r1: number = ranks[corners[3 * t + 1]!]!;
    let r2: number = ranks[corners[3 * t + 2]!]!;
    if (r0 > r1) {
      const tmp: number = r0;
      r0 = r1;
      r1 = tmp;
    }
    if (r1 > r2) {
      const tmp: number = r1;
      r1 = r2;
      r2 = tmp;
    }
    if (r0 > r1) {
      const tmp: number = r0;
      r0 = r1;
      r1 = tmp;
    }
    const s0: number = (levels[r0]! - low) * invSpan;
    const s1: number = (levels[r1]! - low) * invSpan;
    const s2: number = (levels[r2]! - low) * invSpan;
    const w: number = -area * span;
    const meanS: number = (s0 + s1 + s2) / 3;

    if (r1 > r0) {
      const k0: number = w / (3 * (s2 - s0) * (s1 - s0));
      const p0: number = -k0 * s0 * s0 * s0;
      const p1: number = 3 * k0 * s0 * s0;
      const p2: number = -3 * k0 * s0;
      changes[r0] = changes[r0]! + p0;
      changes[first + r0] = changes[first + r0]! + p1;
      changes[second + r0] = changes[second + r0]! + p2;
      changes[third + r0] = changes[third + r0]! + k0;
      changes[r1] = changes[r1]! - p0;
      changes[first + r1] = changes[first + r1]! - p1;
      changes[second + r1] = changes[second + r1]! - p2;
      changes[third + r1] = changes[third + r1]! - k0;
    }
    if (r2 > r1) {
      const k2: number = -w / (3 * (s2 - s1) * (s2 - s0));
      const p0: number = -w * meanS - k2 * s2 * s2 * s2;
      const p1: number = w + 3 * k2 * s2 * s2;
      const p2: number = -3 * k2 * s2;
      changes[r1] = changes[r1]! + p0;
      changes[first + r1] = changes[first + r1]! + p1;
      changes[second + r1] = changes[second + r1]! + p2;
      changes[third + r1] = changes[third + r1]! + k2;
      changes[r2] = changes[r2]! - p0;
      changes[first + r2] = changes[first + r2]! - p1;
      changes[second + r2] = changes[second + r2]! - p2;
      changes[third + r2] = changes[third + r2]! - k2;
    }
    changes[r2] = changes[r2]! - w * meanS;
    changes[first + r2] = changes[first + r2]! + w;
  }

  let a0: number = 0;
  let a1: number = 0;
  let a2: number = 0;
  let a3: number = 0;
  let most: number = -Infinity;
  for (let k: number = 0; k < count - 1; ++k) {
    a0 += changes[k]!;
    a1 += changes[first + k]!;
    a2 += changes[second + k]!;
    a3 += changes[third + k]!;
    if (cubics !== undefined) {
      const base: number = 4 * k;
      cubics[base] = a0;
      cubics[base + 1] = a1;
      cubics[base + 2] = a2;
      cubics[base + 3] = a3;
    }
    const s: number = (levels[k + 1]! - low) * invSpan;
    const below: number = a0 + s * (a1 + s * (a2 + s * a3));
    if (below > most) most = below;
    reached[k] = most;
  }
  into.low = low;
  into.invSpan = invSpan;
  return count;
}

/**
 * Share of the span within which two heights are one level.
 *
 * With the gap `g` a coefficient is at most `1 / (3 * g^2)` of the shown area times the span, so its rounding
 * is about `2^-53 / (3 * g^2)`. For one triangle that is a twelfth of this gap, so a few of them round by as
 * much as the levels move.
 */
const MERGED: number = 1 / 131072;
