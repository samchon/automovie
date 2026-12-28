import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";


import { GARMENT_LANES } from "./GARMENT_LANES";
import type { IGarmentOutline } from "./IGarmentOutline";
import { runGarmentOutline } from "./runGarmentOutline";

/**
 * Way along an outline to the place before the line of the part, seen from an angle.
 *
 * Where the line does not lie behind the outline, it is the place that comes nearest to that.
 */
export function anchorGarmentStrip(
  outline: IGarmentOutline,
  azimuth: number,
): number {
  const { corners } = outline;
  const [cos, sin] = [
    cosBinary64(azimuth),
    sinBinary64(azimuth),
  ];
  let lane: number | null = null;
  let farthest: number = -Infinity;
  let closest: number = 0;
  let least: number = Infinity;
  for (const [i, p] of corners.entries()) {
    const q = corners[(i + 1) % GARMENT_LANES]!;
    const [from, to] = [cos * p[1] - sin * p[0], cos * q[1] - sin * q[0]];
    if (Math.abs(from) < least) [closest, least] = [i, Math.abs(from)];
    if (from >= 0 === to >= 0) continue;
    const t: number = from / (from - to);
    const out: number = cos * (p[0] +
      t * (q[0] -
      p[0])) +
      sin * (p[1] +
      t * (q[1] -
      p[1]));
    if (out > farthest) [lane, farthest] = [i + t, out];
  }
  const at: number = lane ?? closest;
  const whole: number = Math.floor(at);
  const from: number = runGarmentOutline(outline, whole);
  return from + (at - whole) * (runGarmentOutline(outline, whole + 1) - from);
}
