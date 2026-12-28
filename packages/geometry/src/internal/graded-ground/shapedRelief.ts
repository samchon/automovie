import type {
  IAutoMovieHeightRule,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { collisionIndex } from "../environment-runtime/collisionIndex";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";
import { prepareGroundAxes } from "./prepareGroundAxes";

interface IIndexedLine {
  readonly index: number;
  readonly line: IAutoMovieHeightRule.IShapedLine;
  readonly bounds: IAutoMovieWorldBounds;
}

/**
 * Spatial evaluation and authoring diagnostics for shaped terrain relief
 * combining authored height lines, height grids, base planes and noise.
 */
export namespace shapedRelief {
  /** Crossing conflict between two authored height lines of different elevations. */
  export interface ICrossingConflict {
    readonly firstLine: number;
    readonly secondLine: number;
    readonly x: number;
    readonly z: number;
    readonly firstHeight: number;
    readonly secondHeight: number;
  }

  /** Prepare one spatial evaluator for a compiled shaped relief rule. */
  export function prepare(
    relief: IAutoMovieHeightRule.IShaped,
    noiseRelief: IGroundRelief | null,
    onLineRead?: (lineIndex: number) => void,
  ): IGroundRelief {
    const { base, lines = [], grid, order } = relief;
    const indexedLines: IIndexedLine[] = lines.map((line, index) => ({
      index,
      line,
      bounds: lineInfluenceBounds(line),
    }));
    const nearLines = indexedLines.length > 0 ? collisionIndex(indexedLines) : null;
    const gridAxes = grid
      ? prepareGroundAxes({ x: grid.originX, z: grid.originZ }, grid.along)
      : null;

    // Conservative curvature bound for tessellation refinement.
    let curvature: number = noiseRelief ? noiseRelief.curvature : 0;
    for (const line of lines) {
      if (line.falloffWidth > 0) {
        let maxDelta: number = 0;
        for (const h of line.heights) {
          const ref: number = base.originHeight;
          maxDelta = Math.max(maxDelta, Math.abs(h - ref));
        }
        curvature += maxDelta / (line.falloffWidth * line.falloffWidth);
      }
    }
    if (grid && grid.cols >= 2 && grid.rows >= 2) {
      const dx: number = (grid.maxX - grid.minX) / (grid.cols - 1);
      const dz: number = (grid.maxZ - grid.minZ) / (grid.rows - 1);
      const cell: number = Math.min(dx, dz);
      if (cell > 0) {
        let maxRange: number = 0;
        let lo: number = Infinity;
        let hi: number = -Infinity;
        for (const h of grid.heights) {
          if (h < lo) lo = h;
          if (h > hi) hi = h;
        }
        if (hi > lo) maxRange = hi - lo;
        curvature += maxRange / (cell * cell);
      }
    }

    const sampleBase = (x: number, z: number): IGroundSlope => ({
      value: base.originHeight + base.slopeX * x + base.slopeZ * z,
      x: base.slopeX,
      z: base.slopeZ,
    });

    const sampleNoiseDelta = (x: number, z: number): IGroundSlope => {
      if (!noiseRelief || !relief.noise) return { value: 0, x: 0, z: 0 };
      const n = noiseRelief.at(x, z);
      return { value: n.value - relief.noise.mean, x: n.x, z: n.z };
    };

    const sampleShapesOn = (x: number, z: number, under: IGroundSlope): IGroundSlope => {
      let current: IGroundSlope = under;
      if (grid && gridAxes) {
        const local = gridAxes.own(x, z);
        if (
          local.x >= grid.minX &&
          local.x <= grid.maxX &&
          local.z >= grid.minZ &&
          local.z <= grid.maxZ
        ) {
          const sampled = sampleGrid(grid, local.x, local.z);
          const worldSlope = gridAxes.climb(sampled.x, sampled.z);
          current = { value: sampled.value, x: worldSlope.x, z: worldSlope.z };
        }
      }
      if (!nearLines) return current;
      const candidates = nearLines({
        min: { x, y: -1, z },
        max: { x, y: 1, z },
      });
      if (candidates.length === 0) return current;

      let sumW: number = 0;
      let sumWH: number = 0;
      let maxW: number = 0;
      let bestSingle: {
        readonly w: number;
        readonly target: number;
        readonly dWdx: number;
        readonly dWdz: number;
        readonly dHdx: number;
        readonly dHdz: number;
      } | null = null;
      let hitCount: number = 0;

      for (const entry of candidates) {
        onLineRead?.(entry.index);
        const hit = nearestOnLine(entry.line, x, z);
        if (hit === null || hit.distance >= entry.line.falloffWidth) continue;
        const w: number = 1 - hit.distance / entry.line.falloffWidth;
        if (w <= 0) continue;
        ++hitCount;
        sumW += w;
        sumWH += w * hit.height;
        if (w > maxW) maxW = w;
        if (hitCount === 1) {
          const invF: number = 1 / entry.line.falloffWidth;
          bestSingle = {
            w,
            target: hit.height,
            dWdx: hit.distance > 0 ? -hit.ux * invF : 0,
            dWdz: hit.distance > 0 ? -hit.uz * invF : 0,
            dHdx: hit.dHdx,
            dHdz: hit.dHdz,
          };
        }
      }

      if (hitCount === 0 || sumW <= 0) return current;
      if (hitCount === 1 && bestSingle !== null) {
        const delta: number = bestSingle.target - current.value;
        const value: number = current.value + bestSingle.w * delta;
        const sx: number =
          current.x +
          bestSingle.dWdx * delta +
          bestSingle.w * (bestSingle.dHdx - current.x);
        const sz: number =
          current.z +
          bestSingle.dWdz * delta +
          bestSingle.w * (bestSingle.dHdz - current.z);
        return { value, x: sx, z: sz };
      }

      const blendTarget: number = sumWH / sumW;
      const value: number = current.value + maxW * (blendTarget - current.value);
      // Central finite difference over tiny binary64-safe step for multi-line overlap slope.
      const step: number = Math.max(1e-5, weldDistance(1 + Math.abs(x) + Math.abs(z)) * 1e4);
      const evalMulti = (qx: number, qz: number): number => {
        let sW: number = 0;
        let sWH: number = 0;
        let mW: number = 0;
        for (const entry of candidates) {
          const hit = nearestOnLine(entry.line, qx, qz);
          if (hit === null || hit.distance >= entry.line.falloffWidth) continue;
          const w: number = 1 - hit.distance / entry.line.falloffWidth;
          if (w <= 0) continue;
          sW += w;
          sWH += w * hit.height;
          if (w > mW) mW = w;
        }
        const underVal: number = current.value + current.x * (qx - x) + current.z * (qz - z);
        if (sW <= 0) return underVal;
        return underVal + mW * (sWH / sW - underVal);
      };
      return {
        value,
        x: (evalMulti(x + step, z) - evalMulti(x - step, z)) / (2 * step),
        z: (evalMulti(x, z + step) - evalMulti(x, z - step)) / (2 * step),
      };
    };

    return {
      at: (x: number, z: number): IGroundSlope => {
        const b = sampleBase(x, z);
        if (order === "noise-then-shapes") {
          const n = sampleNoiseDelta(x, z);
          return sampleShapesOn(x, z, {
            value: b.value + n.value,
            x: b.x + n.x,
            z: b.z + n.z,
          });
        }
        const shaped = sampleShapesOn(x, z, b);
        const n = sampleNoiseDelta(x, z);
        return {
          value: shaped.value + n.value,
          x: shaped.x + n.x,
          z: shaped.z + n.z,
        };
      },
      curvature,
    };
  }

  /** Detect crossing authored height lines whose target elevations disagree at their intersection. */
  export function findCrossings(
    lines: readonly IAutoMovieHeightRule.IShapedLine[],
  ): readonly ICrossingConflict[] {
    interface ISeg {
      readonly lineIndex: number;
      readonly ax: number;
      readonly az: number;
      readonly ah: number;
      readonly bx: number;
      readonly bz: number;
      readonly bh: number;
      readonly bounds: IAutoMovieWorldBounds;
    }
    const segs: ISeg[] = [];
    for (let li: number = 0; li < lines.length; ++li) {
      const line = lines[li]!;
      const count: number = line.closed ? line.points.length : line.points.length - 1;
      for (let i: number = 0; i < count; ++i) {
        const a = line.points[i]!;
        const b = line.points[(i + 1) % line.points.length]!;
        const ah: number = line.heights[i]!;
        const bh: number = line.heights[(i + 1) % line.heights.length]!;
        segs.push({
          lineIndex: li,
          ax: a.x,
          az: a.z,
          ah,
          bx: b.x,
          bz: b.z,
          bh,
          bounds: {
            min: { x: Math.min(a.x, b.x), y: 0, z: Math.min(a.z, b.z) },
            max: { x: Math.max(a.x, b.x), y: 0, z: Math.max(a.z, b.z) },
          },
        });
      }
    }
    if (segs.length < 2) return [];
    const index = collisionIndex(segs);
    const conflicts: ICrossingConflict[] = [];
    const seenPairs = new Set<string>();

    for (const s1 of segs) {
      for (const s2 of index(s1.bounds)) {
        if (s2.lineIndex <= s1.lineIndex) continue;
        const hit = segmentIntersection(s1.ax, s1.az, s1.bx, s1.bz, s2.ax, s2.az, s2.bx, s2.bz);
        if (!hit) continue;
        const h1: number = s1.ah + hit.t * (s1.bh - s1.ah);
        const h2: number = s2.ah + hit.u * (s2.bh - s2.ah);
        const tol: number = weldDistance(1 + Math.abs(h1) + Math.abs(h2));
        if (Math.abs(h1 - h2) <= tol) continue;
        const pairKey: string = `${s1.lineIndex}:${s2.lineIndex}:${hit.x.toFixed(6)}:${hit.z.toFixed(6)}`;
        if (seenPairs.has(pairKey)) continue;
        seenPairs.add(pairKey);
        conflicts.push({
          firstLine: s1.lineIndex,
          secondLine: s2.lineIndex,
          x: hit.x,
          z: hit.z,
          firstHeight: h1,
          secondHeight: h2,
        });
      }
    }
    return conflicts;
  }

  /** Conservative vertical `[minY, maxY]` range for `groundShape` bounds. */
  export function heightRange(
    relief: IAutoMovieHeightRule.IShaped,
    corners: readonly { readonly x: number; readonly z: number }[],
  ): { readonly min: number; readonly max: number } {
    let min: number = Infinity;
    let max: number = -Infinity;
    for (const p of corners) {
      const y: number = relief.base.originHeight + p.x * relief.base.slopeX + p.z * relief.base.slopeZ;
      if (y < min) min = y;
      if (y > max) max = y;
    }
    for (const line of relief.lines ?? []) {
      for (const h of line.heights) {
        if (h < min) min = h;
        if (h > max) max = h;
      }
    }
    if (relief.grid) {
      for (const h of relief.grid.heights) {
        if (h < min) min = h;
        if (h > max) max = h;
      }
    }
    if (relief.noise) {
      const amp: number = Math.SQRT2 * Math.abs(relief.noise.amplitude);
      min -= amp;
      max += amp;
    }
    return min <= max ? { min, max } : { min: 0, max: 0 };
  }
}

function lineInfluenceBounds(line: IAutoMovieHeightRule.IShapedLine): IAutoMovieWorldBounds {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  for (const p of line.points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  const w: number = Math.max(0, line.falloffWidth);
  return {
    min: { x: minX - w, y: -1, z: minZ - w },
    max: { x: maxX + w, y: 1, z: maxZ + w },
  };
}

function nearestOnLine(
  line: IAutoMovieHeightRule.IShapedLine,
  qx: number,
  qz: number,
): {
  readonly distance: number;
  readonly height: number;
  readonly ux: number;
  readonly uz: number;
  readonly dHdx: number;
  readonly dHdz: number;
} | null {
  const n: number = line.points.length;
  if (n === 0) return null;
  const segCount: number = line.closed ? n : Math.max(1, n - 1);
  let bestDist: number = Infinity;
  let bestHeight: number = 0;
  let bestUx: number = 0;
  let bestUz: number = 0;
  let bestDHdx: number = 0;
  let bestDHdz: number = 0;

  for (let i: number = 0; i < segCount; ++i) {
    const a = line.points[i]!;
    const b = line.points[(i + 1) % n]!;
    const ah: number = line.heights[i]!;
    const bh: number = line.heights[(i + 1) % n]!;
    const abx: number = b.x - a.x;
    const abz: number = b.z - a.z;
    const abLenSq: number = abx * abx + abz * abz;
    let t: number = 0;
    if (abLenSq > 0) {
      t = Math.max(0, Math.min(1, ((qx - a.x) * abx + (qz - a.z) * abz) / abLenSq));
    }
    const cx: number = a.x + t * abx;
    const cz: number = a.z + t * abz;
    const dx: number = qx - cx;
    const dz: number = qz - cz;
    const dist: number = hypotBinary64(dx, dz);
    if (dist < bestDist) {
      bestDist = dist;
      bestHeight = ah + t * (bh - ah);
      bestUx = dist > 0 ? dx / dist : 0;
      bestUz = dist > 0 ? dz / dist : 0;
      if (abLenSq > 0 && t > 0 && t < 1) {
        const rate: number = (bh - ah) / abLenSq;
        bestDHdx = rate * abx;
        bestDHdz = rate * abz;
      } else {
        bestDHdx = 0;
        bestDHdz = 0;
      }
    }
  }
  return bestDist < Infinity
    ? {
        distance: bestDist,
        height: bestHeight,
        ux: bestUx,
        uz: bestUz,
        dHdx: bestDHdx,
        dHdz: bestDHdz,
      }
    : null;
}

function sampleGrid(
  grid: IAutoMovieHeightRule.IShapedGrid,
  x: number,
  z: number,
): IGroundSlope {
  const spanX: number = grid.maxX - grid.minX;
  const spanZ: number = grid.maxZ - grid.minZ;
  const cellX: number = spanX / (grid.cols - 1);
  const cellZ: number = spanZ / (grid.rows - 1);
  const u: number = Math.max(0, Math.min(grid.cols - 1, (x - grid.minX) / cellX));
  const v: number = Math.max(0, Math.min(grid.rows - 1, (z - grid.minZ) / cellZ));
  const ix: number = Math.min(grid.cols - 2, Math.floor(u));
  const iz: number = Math.min(grid.rows - 2, Math.floor(v));
  const fx: number = u - ix;
  const fz: number = v - iz;
  const h00: number = grid.heights[iz * grid.cols + ix]!;
  const h10: number = grid.heights[iz * grid.cols + ix + 1]!;
  const h01: number = grid.heights[(iz + 1) * grid.cols + ix]!;
  const h11: number = grid.heights[(iz + 1) * grid.cols + ix + 1]!;
  const h0: number = h00 + fx * (h10 - h00);
  const h1: number = h01 + fx * (h11 - h01);
  return {
    value: h0 + fz * (h1 - h0),
    x: ((1 - fz) * (h10 - h00) + fz * (h11 - h01)) / cellX,
    z: ((1 - fx) * (h01 - h00) + fx * (h11 - h10)) / cellZ,
  };
}

function segmentIntersection(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
): { readonly t: number; readonly u: number; readonly x: number; readonly z: number } | null {
  const rX: number = bx - ax;
  const rZ: number = bz - az;
  const sX: number = dx - cx;
  const sZ: number = dz - cz;
  const denom: number = rX * sZ - rZ * sX;
  const tol: number = weldDistance(1 + hypotBinary64(rX, rZ) + hypotBinary64(sX, sZ));
  if (Math.abs(denom) <= tol) return null;
  const qpX: number = cx - ax;
  const qpZ: number = cz - az;
  const t: number = (qpX * sZ - qpZ * sX) / denom;
  const u: number = (qpX * rZ - qpZ * rX) / denom;
  if (t < -1e-9 || t > 1 + 1e-9 || u < -1e-9 || u > 1 + 1e-9) return null;
  const tc: number = Math.max(0, Math.min(1, t));
  const uc: number = Math.max(0, Math.min(1, u));
  return { t: tc, u: uc, x: ax + tc * rX, z: az + tc * rZ };
}
