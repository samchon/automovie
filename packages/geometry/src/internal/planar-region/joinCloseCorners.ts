import type { IAutoMovieVector2 } from "@automovie/interface";

import { weldDistance } from "../mesh-topology/weldDistance";

interface ICachedCorner<Corner extends IAutoMovieVector2> {
  readonly point: Corner;
  readonly x: number;
  readonly y: number;
  readonly order: number;
}

/**
 * Join boundaries that meet up to rounding.
 *
 * A mesh of this size welds corners within `weldDistance`, so a gap or an
 * overlap below it would be a crack of no width. A corner that close to an
 * earlier corner takes its place, and a corner that close to an edge is
 * inserted into that edge, each as the same object.
 */
export function joinCloseCorners<Corner extends IAutoMovieVector2>(
  rings: readonly (readonly Corner[])[],
): Corner[][] {
  let reach: number = 0;
  let totalPoints: number = 0;
  const ringCoords: { readonly point: Corner; readonly x: number; readonly y: number }[][] =
    new Array(rings.length);
  for (let r: number = 0; r < rings.length; ++r) {
    const ring: readonly Corner[] = rings[r]!;
    totalPoints += ring.length;
    const coords: { readonly point: Corner; readonly x: number; readonly y: number }[] =
      new Array(ring.length);
    for (let i: number = 0; i < ring.length; ++i) {
      const point: Corner = ring[i]!;
      const x: number = point.x;
      const y: number = point.y;
      coords[i] = { point, x, y };
      const ax: number = Math.abs(x);
      const ay: number = Math.abs(y);
      if (ax > reach) reach = ax;
      if (ay > reach) reach = ay;
    }
    ringCoords[r] = coords;
  }
  const near: number = weldDistance(reach);
  const near2: number = near * near;
  const corners: ICachedCorner<Corner>[] = [];
  const useGrid: boolean = near > 0 && totalPoints > 16;
  const cells: Map<string, ICachedCorner<Corner>[]> | null = useGrid
    ? new Map()
    : null;
  const joined: ICachedCorner<Corner>[][] = new Array(rings.length);

  for (let r: number = 0; r < ringCoords.length; ++r) {
    const coords = ringCoords[r]!;
    const out: ICachedCorner<Corner>[] = new Array(coords.length);
    for (let i: number = 0; i < coords.length; ++i) {
      const { point, x, y } = coords[i]!;
      let known: ICachedCorner<Corner> | undefined;
      if (cells !== null) {
        const cx: number = Math.floor(x / near);
        const cy: number = Math.floor(y / near);
        for (let dx: number = -1; dx <= 1; ++dx) {
          for (let dy: number = -1; dy <= 1; ++dy) {
            const bucket = cells.get(`${cx + dx},${cy + dy}`);
            if (bucket === undefined) continue;
            for (let b: number = 0; b < bucket.length; ++b) {
              const cand = bucket[b]!;
              const ddx: number = cand.x - x;
              const ddy: number = cand.y - y;
              if (
                ddx * ddx + ddy * ddy <= near2 &&
                (known === undefined || cand.order < known.order)
              )
                known = cand;
            }
          }
        }
        if (known === undefined) {
          known = { point, x, y, order: corners.length };
          corners.push(known);
          const key: string = `${cx},${cy}`;
          const bucket = cells.get(key);
          if (bucket !== undefined) bucket.push(known);
          else cells.set(key, [known]);
        }
      } else {
        for (let c: number = 0; c < corners.length; ++c) {
          const cand = corners[c]!;
          const ddx: number = cand.x - x;
          const ddy: number = cand.y - y;
          if (ddx * ddx + ddy * ddy <= near2) {
            known = cand;
            break;
          }
        }
        if (known === undefined) {
          known = { point, x, y, order: corners.length };
          corners.push(known);
        }
      }
      out[i] = known;
    }
    joined[r] = out;
  }

  // Sort unique welded corners by x once so each edge queries only corners inside its x-span +- near.
  const sortedByX: ICachedCorner<Corner>[] = corners.slice().sort((a, b) => a.x - b.x);
  const xs: Float64Array = new Float64Array(sortedByX.length);
  for (let i: number = 0; i < sortedByX.length; ++i) xs[i] = sortedByX[i]!.x;

  const lowerBoundX = (target: number): number => {
    let lo: number = 0;
    let hi: number = xs.length;
    while (lo < hi) {
      const mid: number = (lo + hi) >> 1;
      if (xs[mid]! < target) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const result: Corner[][] = new Array(joined.length);
  for (let r: number = 0; r < joined.length; ++r) {
    const ring = joined[r]!;
    const out: Corner[] = [];
    const ringLen: number = ring.length;
    for (let index: number = 0; index < ringLen; ++index) {
      const from = ring[index]!;
      const to = ring[index + 1 === ringLen ? 0 : index + 1]!;
      const dx: number = to.x - from.x;
      const dy: number = to.y - from.y;
      const length: number = Math.sqrt(dx * dx + dy * dy);
      if (length === 0) continue;
      out.push(from.point);
      const minX: number = (from.x < to.x ? from.x : to.x) - near;
      const maxX: number = (from.x > to.x ? from.x : to.x) + near;
      const minY: number = (from.y < to.y ? from.y : to.y) - near;
      const maxY: number = (from.y > to.y ? from.y : to.y) + near;
      const nearLen: number = near * length;
      const inserted: { readonly point: Corner; readonly proj: number }[] = [];
      for (let k: number = lowerBoundX(minX); k < sortedByX.length; ++k) {
        if (xs[k]! > maxX) break;
        const cand = sortedByX[k]!;
        if (cand.point === from.point || cand.point === to.point) continue;
        if (cand.y < minY || cand.y > maxY) continue;
        const px: number = cand.x - from.x;
        const py: number = cand.y - from.y;
        const proj: number = (px * dx + py * dy) / length;
        if (proj > 0 && proj < length && Math.abs(px * dy - py * dx) <= nearLen)
          inserted.push({ point: cand.point, proj });
      }
      if (inserted.length > 1) inserted.sort((a, b) => a.proj - b.proj);
      for (let k: number = 0; k < inserted.length; ++k)
        out.push(inserted[k]!.point);
    }
    result[r] = out;
  }
  return result;
}
