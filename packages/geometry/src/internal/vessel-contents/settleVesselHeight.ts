import type { IVesselFaces } from "./IVesselFaces";
import type { IVesselSweep } from "./IVesselSweep";
import { meanTriangleDepth } from "./meanTriangleDepth";

/** Most steps along the slope before halving takes over. */
const MAX_SLOPE_STEPS: number = 4;

/** Share of the room by which the volume below a surface may miss, about a billionth. */
const SETTLED: number = 1 / 1073741824;

/**
 * Take a height of the sweep to the volume that all triangles give there.
 *
 * A sweep takes corners that lie very close for one level, so its height can miss. Mostly the first sum
 * already confirms it, and otherwise the slope of the sweep closes in on the volume within a few more.
 *
 * @param wanted Cubic metres below the surface.
 * @param seed Height from the sweep.
 * @param slope Square metres of the surface at that height, from the sweep.
 * @param low Height of the lowest corner.
 * @param high Height of the highest corner.
 */
export function settleVesselHeight(
  { corners, volume }: Pick<IVesselFaces, "corners" | "volume">,
  { heights, shown }: Pick<IVesselSweep, "heights" | "shown">,
  wanted: number,
  seed: number,
  slope: number,
  low: number,
  high: number,
): number {
  let lo: number = low;
  let hi: number = high;
  let height: number = Math.min(high, Math.max(low, seed));
  for (let step: number = 0; ; ++step) {
    let below: number = 0;
    for (let t: number = 0; t < shown.length; ++t) {
      const a: number = height - heights[corners[3 * t]!]!;
      const b: number = height - heights[corners[3 * t + 1]!]!;
      const c: number = height - heights[corners[3 * t + 2]!]!;
      if (a > 0 || b > 0 || c > 0) below -= shown[t]! * meanTriangleDepth(a, b, c);
    }
    const missing: number = wanted - below;
    if (Math.abs(missing) <= SETTLED * volume) return height;
    if (missing > 0) lo = height;
    else hi = height;
    const middle: number = lo + (hi - lo) / 2;
    if (middle === lo || middle === hi) return height;
    const next: number = step < MAX_SLOPE_STEPS && slope > 0
      ? height + missing / slope
      : middle;
    height = next > lo && next < hi ? next : middle;
  }
}
