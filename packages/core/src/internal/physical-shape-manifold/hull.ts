import { walkFloorHull } from "../planar-polygon/walkFloorHull";
import type { IFlat } from "./IFlat";

/*
 * Counter-clockwise convex hull, merging points within the band; one or two
 * points for a degenerate set.
 */
export function hull(points: readonly IFlat[], band: number): IFlat[] {
  const n: number = points.length;
  if (n <= 1) return n === 1 ? [points[0]!] : [];
  const sorted: IFlat[] = new Array<IFlat>(n);
  for (let i: number = 0; i < n; ++i) sorted[i] = points[i]!;
  if (n <= 16) {
    for (let i: number = 1; i < n; ++i) {
      const key: IFlat = sorted[i]!;
      const kx: number = key.x;
      const ky: number = key.y;
      let j: number = i - 1;
      while (j >= 0) {
        const cur: IFlat = sorted[j]!;
        if (cur.x < kx || (cur.x === kx && cur.y <= ky)) break;
        sorted[j + 1] = cur;
        j--;
      }
      sorted[j + 1] = key;
    }
  } else {
    sorted.sort((p: IFlat, q: IFlat): number => p.x - q.x || p.y - q.y);
  }
  let uLen: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const p: IFlat = sorted[i]!;
    const px: number = p.x;
    const py: number = p.y;
    let duplicate: boolean = false;
    for (let j: number = 0; j < uLen; ++j) {
      const q: IFlat = sorted[j]!;
      const dx: number = px - q.x;
      const dy: number = py - q.y;
      if (
        Math.abs(dx) <= band &&
        Math.abs(dy) <= band &&
        Math.hypot(dx, dy) <= band
      ) {
        duplicate = true;
        break;
      }
    }
    if (!duplicate) sorted[uLen++] = p;
  }
  sorted.length = uLen;
  if (uLen <= 2) return sorted;
  const result: IFlat[] = walkFloorHull(sorted);
  if (result.length >= 3) return result;
  // Collinear: the two extreme points.
  return [sorted[0]!, sorted[uLen - 1]!];
}
