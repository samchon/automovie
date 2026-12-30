import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { siteKernel } from "./siteKernel";

/** Sum the sites in the same order and with the same kernel as the system. */
export function sumSites(
  sites: Float64Array,
  dimensions: 3 | 4,
  reach: number,
  point: readonly number[],
): AutoMovieVector3Tuple {
  const x: number = point[0]!;
  const y: number = point[1]!;
  const z: number = point[2]!;
  const w: number = dimensions === 4 ? point[3]! : 0;
  let ax: number = 0;
  let ay: number = 0;
  let az: number = 0;
  for (let o: number = 0; o < sites.length; o += dimensions + 3) {
    // A coordinate difference alone is a lower bound on the radius.
    // Reject as soon as it reaches the closed boundary of zero support.
    const dx: number = x - sites[o]!;
    if (Math.abs(dx) >= reach) continue;
    const dy: number = y - sites[o + 1]!;
    if (Math.abs(dy) >= reach) continue;
    const dz: number = z - sites[o + 2]!;
    if (Math.abs(dz) >= reach) continue;
    const dw: number = dimensions === 4 ? w - sites[o + 3]! : 0;
    if (Math.abs(dw) >= reach) continue;
    const own: number = siteKernel(hypotBinary64(dx, dy, dz, dw) / reach);
    if (own === 0) continue;
    const base: number = o + dimensions;
    ax += own * sites[base]!;
    ay += own * sites[base + 1]!;
    az += own * sites[base + 2]!;
  }
  return [ax, ay, az];
}
