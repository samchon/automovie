import { AutoMovieGeometryTriangleGeometryOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLashAnchor } from "./IHumanLashAnchor";
import type { IHumanLashSurface } from "./IHumanLashSurface";

const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

/**
 * Prepare the search for the skin under points near one lid.
 *
 * A point is placed by least squares on whichever triangle near the lid lies
 * closest.
 *
 * @reference [HumanGenProc](https://github.com/SamG-Coder/HumanGenProc): the least squares
 *   of a lash's anchor. It searches the quads of its margin, whose edges it knows by their
 *   exact depth, and a generated margin has no such quads
 *
 * @param surface Rest skin.
 * @param rim Body vertices of the lid's back edge.
 * @param reach Distance from the rim that is searched, metres.
 */
export function prepareHumanLashAnchor(
  surface: Pick<IHumanLashSurface, "indices" | "positions" | "ranges">,
  rim: readonly number[],
  reach: number,
): (point: AutoMovieVector3Tuple) => IHumanLashAnchor {
  const { positions, indices }: typeof surface = surface;
  const low: AutoMovieVector3Tuple = [Infinity, Infinity, Infinity];
  const high: AutoMovieVector3Tuple = [-Infinity, -Infinity, -Infinity];
  for (const vertex of rim)
    for (let k: number = 0; k < 3; ++k) {
      low[k] = Math.min(low[k]!, positions[3 * vertex + k]! - reach);
      high[k] = Math.max(high[k]!, positions[3 * vertex + k]! + reach);
    }
  const near: number[] = [];
  const bounds: number[] = [];
  const ranges = surface.ranges?.(low[1], high[1]) ??
    [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let offset: number = start; offset < stop; offset += 3) {
      const a: number = indices[offset]!;
      const b: number = indices[offset + 1]!;
      const c: number = indices[offset + 2]!;
      const ax: number = positions[3 * a]!;
      const bx: number = positions[3 * b]!;
      const cx: number = positions[3 * c]!;
      const minX: number = Math.min(ax, bx, cx);
      const maxX: number = Math.max(ax, bx, cx);
      if (maxX < low[0] || minX > high[0]) continue;
      const ay: number = positions[3 * a + 1]!;
      const by: number = positions[3 * b + 1]!;
      const cy: number = positions[3 * c + 1]!;
      const minY: number = Math.min(ay, by, cy);
      const maxY: number = Math.max(ay, by, cy);
      if (maxY < low[1] || minY > high[1]) continue;
      const az: number = positions[3 * a + 2]!;
      const bz: number = positions[3 * b + 2]!;
      const cz: number = positions[3 * c + 2]!;
      const minZ: number = Math.min(az, bz, cz);
      const maxZ: number = Math.max(az, bz, cz);
      if (maxZ < low[2] || minZ > high[2]) continue;
      near.push(a, b, c);
      bounds.push(minX, maxX, minY, maxY, minZ, maxZ);
    }

  const triCount: number = near.length / 3;
  const zMinAll: number = low[2];
  const zSpan: number = high[2] - zMinAll;
  const binSize: number = zSpan > 0 ? zSpan / Z_BINS : 1;
  const invBin: number = 1 / binSize;
  const bins: number[][] = Array.from({ length: Z_BINS }, (): number[] => []);
  for (let tri: number = 0; tri < triCount; ++tri) {
    const tMinZ: number = bounds[6 * tri + 4]!;
    const tMaxZ: number = bounds[6 * tri + 5]!;
    const b0: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((tMinZ - zMinAll) * invBin)));
    const b1: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((tMaxZ - zMinAll) * invBin)));
    for (let b: number = b0; b <= b1; ++b) bins[b]!.push(tri);
  }

  const stamp: Uint32Array = new Uint32Array(triCount);
  let queryId: number = 0;
  const weights: Float64Array = new Float64Array(3);
  return ([x, y, z]: AutoMovieVector3Tuple): IHumanLashAnchor => {
    const id: number = ++queryId;
    const startBin: number = Math.max(0, Math.min(Z_BINS - 1, Math.floor((z - zMinAll) * invBin)));
    let nearest: number = Infinity;
    let bestTri: number = -1;
    let bestWa: number = 0;
    let bestWb: number = 0;
    let bestWc: number = 0;
    const checkBin = (b: number): void => {
      const list: readonly number[] = bins[b]!;
      for (let k: number = 0; k < list.length; ++k) {
        const tri: number = list[k]!;
        if (stamp[tri] === id) continue;
        stamp[tri] = id;
        const bo: number = 6 * tri;
        const dx: number = x < bounds[bo]! ? bounds[bo]! - x : x > bounds[bo + 1]! ? x - bounds[bo + 1]! : 0;
        const dy: number = y < bounds[bo + 2]! ? bounds[bo + 2]! - y : y > bounds[bo + 3]! ? y - bounds[bo + 3]! : 0;
        const dz: number = z < bounds[bo + 4]! ? bounds[bo + 4]! - z : z > bounds[bo + 5]! ? z - bounds[bo + 5]! : 0;
        if (dx * dx + dy * dy + dz * dz > nearest) continue;
        const a: number = 3 * near[3 * tri]!;
        const bIdx: number = 3 * near[3 * tri + 1]!;
        const c: number = 3 * near[3 * tri + 2]!;
        const distance: number = closestPointOnTriangle(
          x,
          y,
          z,
          positions[a]!,
          positions[a + 1]!,
          positions[a + 2]!,
          positions[bIdx]!,
          positions[bIdx + 1]!,
          positions[bIdx + 2]!,
          positions[c]!,
          positions[c + 1]!,
          positions[c + 2]!,
          weights,
        );
        if (distance > nearest || (distance === nearest && tri >= bestTri)) continue;
        nearest = distance;
        bestTri = tri;
        bestWa = weights[0]!;
        bestWb = weights[1]!;
        bestWc = weights[2]!;
      }
    };
    checkBin(startBin);
    for (let ring: number = 1; ring < Z_BINS; ++ring) {
      const leftBin: number = startBin - ring;
      const rightBin: number = startBin + ring;
      const leftGap: number = z - (zMinAll + (leftBin + 1) * binSize);
      const rightGap: number = (zMinAll + rightBin * binSize) - z;
      const checkLeft: boolean = leftBin >= 0 && (leftGap <= 0 || leftGap * leftGap <= nearest);
      const checkRight: boolean = rightBin < Z_BINS && (rightGap <= 0 || rightGap * rightGap <= nearest);
      if (!checkLeft && !checkRight) break;
      if (checkLeft) checkBin(leftBin);
      if (checkRight) checkBin(rightBin);
    }
    const ca: number = near[3 * bestTri]!;
    const cb: number = near[3 * bestTri + 1]!;
    const cc: number = near[3 * bestTri + 2]!;
    const a: number = 3 * ca;
    const bIdx: number = 3 * cb;
    const c: number = 3 * cc;
    return {
      corners: [ca, cb, cc],
      weights: [bestWa, bestWb, bestWc],
      point: [
        bestWa * positions[a]! + bestWb * positions[bIdx]! + bestWc * positions[c]!,
        bestWa * positions[a + 1]! + bestWb * positions[bIdx + 1]! + bestWc * positions[c + 1]!,
        bestWa * positions[a + 2]! + bestWb * positions[bIdx + 2]! + bestWc * positions[c + 2]!,
      ],
    };
  };
}

/** Lateral bins along the eyelid width for ring-expanding closest-triangle search. */
const Z_BINS: number = 16;
