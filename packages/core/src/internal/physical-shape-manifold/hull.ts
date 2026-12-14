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
  if (uLen <= 2) {
    sorted.length = uLen;
    return sorted;
  }

  const result: IFlat[] = [];
  // Lower hull.
  for (let i: number = 0; i < uLen; ++i) {
    const p: IFlat = sorted[i]!;
    while (result.length >= 2) {
      const o: IFlat = result[result.length - 2]!;
      const a: IFlat = result[result.length - 1]!;
      if ((a.x - o.x) * (p.y - o.y) - (a.y - o.y) * (p.x - o.x) <= 0)
        result.pop();
      else break;
    }
    result.push(p);
  }
  result.pop();
  const lowerLen: number = result.length;
  // Upper hull.
  for (let i: number = uLen - 1; i >= 0; --i) {
    const p: IFlat = sorted[i]!;
    while (result.length >= lowerLen + 2) {
      const o: IFlat = result[result.length - 2]!;
      const a: IFlat = result[result.length - 1]!;
      if ((a.x - o.x) * (p.y - o.y) - (a.y - o.y) * (p.x - o.x) <= 0)
        result.pop();
      else break;
    }
    result.push(p);
  }
  result.pop();
  if (result.length >= 3) return result;
  // Collinear: the two extreme points.
  return [sorted[0]!, sorted[uLen - 1]!];
}
