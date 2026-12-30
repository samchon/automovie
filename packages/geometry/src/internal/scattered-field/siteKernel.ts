import { powBinary64 } from "../binary64/binary64Operations/powBinary64";

/** Share of a site's strength at a distance in units of the reach. */
export function siteKernel(d: number): number {
  return d >= 1 ? 0 : powBinary64(1 - d, 5) * (5 * d + 1);
}
