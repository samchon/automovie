import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";
import { SAME_DIRECTION } from "./SAME_DIRECTION";
import { climbSeparation } from "./climbSeparation";
import { readGapAlong } from "./readGapAlong";

/**
 * Separate two cores of which one at least has a disc, after a search has separated the
 * polygons around them.
 *
 * Apart there is one greatest gap, and the climb from the direction of the search finds it.
 * Inside there may be several. The polygons stand out of the discs by a known margin, and
 * the climb goes from each way out of theirs that is within that margin of the shortest. Each
 * climb ends at a way that is the shortest around it. It is no longer than the shortest of the
 * polygons, and the shortest of all is shorter than that by at most the margin. So this bounds
 * the error, and nothing proves that there is none. The gap has a corner along the axis of a
 * disc, which a climb does not cross, so both ways along it are compared by themselves.
 *
 * Reads `work.relative` and `work.ways`. Writes the normal, the gap without the radii and a
 * point on A's supporting plane to `work.found`.
 *
 * @returns Whether another way out is as short.
 */
export function separateRoundCores(
  a: ISeparationCore,
  b: ISeparationCore,
  work: ISeparationWorkspace,
  margin: number,
): boolean {
  const { found, relative: m, tilt, ways } = work;
  if (b.disc !== null) {
    const { axis } = b.disc;
    for (let k: number = 0; k < 3; ++k)
      tilt[k] = m[3 *
      k]! * axis[0]! + m[3 * k +
      1]! * axis[1]! + m[3 * k +
      2]! * axis[2]!;
  }
  const level: number = Math.max(a.tolerance, b.tolerance);
  const rounding: number = 16 *
    Number.EPSILON *
    (a.reach +
    b.reach +
    Math.sqrt(m[9]! ** 2 + m[10]! ** 2 + m[11]! ** 2));
  /** What the polygons leave in the best direction. */
  let limit: number = -Infinity;
  for (let i: number = 0; i < ways.length; i += 4)
    limit = Math.max(limit, ways[i]!);
  let best: number = -Infinity, x: number = 0, y: number = 0, z: number = 0;
  let several: boolean = false;
  if (a.disc !== null) {
    const axis: Float64Array = a.disc.axis;
    for (let sign: number = -1; sign < 2; sign += 2) {
      found[0] = sign * axis[0]!;
      found[1] = sign * axis[1]!;
      found[2] = sign * axis[2]!;
      found[3] = readGapAlong(a, b, work, found[0]!, found[1]!, found[2]!);
      compare();
    }
  }
  if (b.disc !== null) {
    const parallel: boolean = a.disc !== null &&
      Math.abs(
        a.disc.axis[0]! * tilt[0]! +
        a.disc.axis[1]! * tilt[1]! +
        a.disc.axis[2]! * tilt[2]!,
      ) >= SAME_DIRECTION;
    if (!parallel) {
      for (let sign: number = -1; sign < 2; sign += 2) {
        found[0] = sign * tilt[0]!;
        found[1] = sign * tilt[1]!;
        found[2] = sign * tilt[2]!;
        found[3] = readGapAlong(a, b, work, found[0]!, found[1]!, found[2]!);
        compare();
      }
    }
  }
  const cutoff: number = limit - margin;
  // Deduplicate qualifying polygon seed directions within SAME_DIRECTION before climbing.
  const climbed: number[] = [];
  for (let i: number = 0; i < ways.length; i += 4) {
    if (ways[i]! < cutoff) continue;
    const wx: number = ways[i + 1]!;
    const wy: number = ways[i + 2]!;
    const wz: number = ways[i + 3]!;
    let duplicate: boolean = false;
    for (let j: number = 0; j < climbed.length; j += 3) {
      if (wx * climbed[j]! + wy * climbed[j + 1]! + wz * climbed[j + 2]! >= SAME_DIRECTION) {
        duplicate = true;
        break;
      }
    }
    if (duplicate) continue;
    climbed.push(wx, wy, wz);
    found[0] = wx;
    found[1] = wy;
    found[2] = wz;
    climbSeparation(a, b, work);
    compare();
  }
  let most: number = -Infinity;
  for (let o: number = 0; o < 3 * a.count; o += 3)
    most =
      Math.max(most, a.vertices[o]! * x + a.vertices[o + 1]! * y + a.vertices[o + 2]! * z);
  if (a.disc !== null) {
    const { axis, radius } = a.disc;
    const cx: number = y * axis[2]! -
      z * axis[1]!, cy: number = z * axis[0]! -
      x * axis[2]!, cz: number = x * axis[1]! -
      y * axis[0]!;
    most += radius * Math.sqrt(cx * cx + cy * cy + cz * cz);
  }
  found[0] = x;
  found[1] = y;
  found[2] = z;
  found[3] = best;
  found[4] = most * x;
  found[5] = most * y;
  found[6] = most * z;
  // Two solids that are apart have one distance and one direction.
  return several && best <= level;

  function compare(): void {
    const gap: number = found[3]!;
    if (gap < best - level) return;
    const other: boolean = found[0]! * x + found[1]! * y + found[2]! * z <
      SAME_DIRECTION;
    if (gap > best + level) several = false;
    else if (other) several = true;
    if (gap <= best + rounding) return;
    best = gap;
    x = found[0]!;
    y = found[1]!;
    z = found[2]!;
  }
}
