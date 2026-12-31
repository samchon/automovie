import type {
  IAutoMovieHeightRule,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { collisionIndex } from "../environment-runtime/collisionIndex";
import { weldDistance } from "../mesh-topology/weldDistance";
import { planeHeight } from "../surface-ground/planeHeight";
import { horizontalDistance } from "../vectors/vector3/horizontalDistance";
import type { IGroundRelief } from "./IGroundRelief";
import type { IGroundSlope } from "./IGroundSlope";
import { groundHeightRange } from "./groundHeightRange";
import { prepareGroundAxes } from "./prepareGroundAxes";

interface IIndexedLine {
  readonly index: number;
  readonly line: IAutoMovieHeightRule.IShapedLine;
  readonly segments: (bounds: IAutoMovieWorldBounds) => readonly { index: number }[];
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
  ): IGroundRelief & {
    blend: (x: number, z: number, under: IGroundSlope) => IGroundSlope;
    borderError: (corners: readonly number[], radius: number, rate: number, height: number) => number;
  } {
    const { base, lines = [], grid, order } = relief;
    const { originHeight, slopeX, slopeZ } = base;
    const indexedLines: IIndexedLine[] = lines.map((line, index) => ({
      index,
      line,
      bounds: lineInfluenceBounds(line),
      segments: collisionIndex(Array.from({
        length: line.closed ? line.points.length : Math.max(0, line.points.length - 1),
      }, (_, i) => {
        const a = line.points[i]!;
        const b = line.points[(i + 1) % line.points.length]!;
        const w = line.falloffWidth + weldDistance(Math.max(Math.abs(a.x), Math.abs(a.z), Math.abs(b.x), Math.abs(b.z)));
        return { index: i, bounds: {
          min: { x: Math.min(a.x, b.x) - w, y: 0, z: Math.min(a.z, b.z) - w },
          max: { x: Math.max(a.x, b.x) + w, y: 0, z: Math.max(a.z, b.z) + w },
        } };
      })),
    }));
    const nearLines = indexedLines.length > 0 ? collisionIndex(indexedLines) : null;
    const gridAxes = grid
      ? prepareGroundAxes({ x: grid.originX, z: grid.originZ }, grid.along)
      : null;

    // Conservative curvature bound for tessellation refinement.
    let curvature: number = noiseRelief ? noiseRelief.curvature : 0;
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
      value: planeHeight(originHeight, slopeX, slopeZ, x, z),
      x: slopeX,
      z: slopeZ,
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

      const hits = [];
      let exact;
      let closest;
      let sum = 0;
      let total = 0;
      for (const entry of candidates) {
        onLineRead?.(entry.index);
        const hit = nearestOnLine(entry, x, z);
        const width = entry.line.falloffWidth;
        if (!hit || hit.distance >= width) continue;
        if (hit.distance === 0) {
          exact ??= { hit, width };
          continue;
        }
        const w = 1 - hit.distance / width;
        const weight = w * width / hit.distance;
        sum += weight;
        total += weight * hit.height;
        if (!closest || w > closest.w) closest = { hit, width, w };
        hits.push({ hit, width, weight });
      }
      if (exact) {
        // At a line the competing weights remain finite. Their first-order
        // correction to its target has opposite signs on its two sides.
        const { hit, width } = exact;
        const { height: value, dHdx: sx, dHdz: sz, ux, uz } = hit;
        const delta = (value - current.value + sum * value - total) / width;
        if (delta === 0 || (!ux && !uz)) return { value, x: sx, z: sz };
        const dx = delta * ux;
        const dz = delta * uz;
        return { value, x: sx, z: sz, across: { x: ux, z: uz },
          sides: [{ x: sx + dx, z: sz + dz }, { x: sx - dx, z: sz - dz }] };
      }
      if (!closest || !sum) return current;
      const { hit: nearest, w, width } = closest;
      const target = hits.length === 1 ? nearest.height : total / sum;
      let tx = 0;
      let tz = 0;
      for (const { hit, weight, width: span } of hits) {
        // Differentiate the normalized weights, including their denominator.
        const change = (target - hit.height) * span / (hit.distance * hit.distance);
        tx += (weight * hit.dHdx + change * hit.ux) / sum;
        tz += (weight * hit.dHdz + change * hit.uz) / sum;
      }
      const delta = target - current.value;
      return {
        value: current.value + w * delta,
        x: current.x + w * (tx - current.x) - nearest.ux * delta / width,
        z: current.z + w * (tz - current.z) - nearest.uz * delta / width,
      };
    };

    return {
      blend: sampleShapesOn,
      borderError: (corners, radius, rate, height) => {
        if (!nearLines) return 0;
        const xs = [corners[0]!, corners[2]!, corners[4]!];
        const zs = [corners[1]!, corners[3]!, corners[5]!];
        const box = {
          min: { x: Math.min(...xs), y: 0, z: Math.min(...zs) },
          max: { x: Math.max(...xs), y: 0, z: Math.max(...zs) },
        };
        const nearby = nearLines(box);
        let error = 0;
        for (const entry of nearby) {
          const { points, heights, falloffWidth: width } = entry.line;
          const a = points[0]!;
          const b = points[points.length - 1]!;
          const dx = b.x - a.x;
          const dz = b.z - a.z;
          const square = dx * dx + dz * dz;
          const cap = xs.some((x, k) => {
            const t = (x - a.x) * dx + (zs[k]! - a.z) * dz;
            return t < 0 || t > square;
          });
          let rise = 0;
          let gap = 0;
          for (const { index: i } of entry.segments(box)) {
            const p = points[i]!;
            const q = points[i + 1]!;
            const span = horizontalDistance(p, q);
            if (span) rise = Math.max(rise, Math.abs(heights[i + 1]! - heights[i]!) / span);
            gap = Math.max(gap, Math.abs(heights[i]! - height), Math.abs(heights[i + 1]! - height));
          }
          // The mesh cuts at stations and shoulders. Between them the extra
          // interpolation error is the product of two changes along an edge.
          error += cap || nearby.length > 1
            ? (rise + rate + (gap + rate * radius) / width) * radius
            : (rise + rate) * radius * radius / width;
        }
        return error;
      },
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
          ...(shaped.across ? { across: shaped.across } : {}),
          ...(shaped.sides ? { sides: shaped.sides.map((side) => ({ x: side.x + n.x, z: side.z + n.z })) } : {}),
        };
      },
      curvature,
      ...(nearLines ? { bend: (corners: readonly number[], radius: number): number => {
        const xs = [corners[0]!, corners[2]!, corners[4]!];
        const zs = [corners[1]!, corners[3]!, corners[5]!];
        const box = {
          min: { x: Math.min(...xs), y: 0, z: Math.min(...zs) },
          max: { x: Math.max(...xs), y: 0, z: Math.max(...zs) },
        };
        let bend = curvature * radius;
        for (const entry of nearLines(box)) {
          const { points, heights, falloffWidth: width } = entry.line;
          let spread = 0;
          for (const { index: i } of entry.segments(box)) {
            const j = (i + 1) % points.length;
            const a = points[i]!;
            const b = points[j]!;
            const dx = b.x - a.x;
            const dz = b.z - a.z;
            const length = hypotBinary64(dx, dz);
            const rate = length ? Math.abs(heights[j]! - heights[i]!) / length : 0;
            const baseRate = hypotBinary64(slopeX, slopeZ);
            const delta = Math.max(Math.abs(heights[i]! - sampleBase(a.x, a.z).value),
              Math.abs(heights[j]! - sampleBase(b.x, b.z).value)) + baseRate * width;
            if (length > 0 && !grid && !noiseRelief && points.length === 2 && lines.length === 1) {
              const along = xs.map((x, k) => ((x - a.x) * dx + (zs[k]! - a.z) * dz) / length);
              const offsets = xs.map((x, k) => ((x - a.x) * dz - (zs[k]! - a.z) * dx) / length);
              const lo = Math.min(...offsets);
              const hi = Math.max(...offsets);
              if (lo >= width || hi <= -width) continue;
              // The mesh cuts each side strip. Its blend is a product of
              // two affine functions, with Hessian norm at most 2 |g| / width.
              if (Math.min(...along) >= 0 && Math.max(...along) <= length &&
                  (lo < width && hi > -width)) {
                spread = Math.max(spread, 2 * (rate + baseRate) * radius / width);
                continue;
              }
            }
            spread = Math.max(spread, 2 * (rate + baseRate + delta / width));
          }
          bend += spread;
        }
        return bend;
      } } : {}),
    };
  }

  /** Detect crossing authored height lines whose target elevations disagree at their intersection. */
  export function findCrossings(
    lines: readonly IAutoMovieHeightRule.IShapedLine[],
  ): readonly ICrossingConflict[] {
    interface ISeg {
      readonly ordinal: number;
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
          ordinal: segs.length,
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
        if (s2.ordinal <= s1.ordinal) continue;
        for (const hit of segmentIntersections(s1.ax, s1.az, s1.bx, s1.bz, s2.ax, s2.az, s2.bx, s2.bz)) {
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
    }
    return conflicts;
  }

  /** Conservative vertical `[minY, maxY]` range for `groundShape` bounds. */
  export function heightRange(
    relief: IAutoMovieHeightRule.IShaped,
    corners: readonly { readonly x: number; readonly z: number }[],
  ): { readonly min: number; readonly max: number } {
    return groundHeightRange(relief, corners);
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
  entry: IIndexedLine,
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
  const { line } = entry;
  const n = line.points.length;
  const point = { x: qx, y: 0, z: qz };
  let bestDist: number = Infinity;
  let bestHeight: number = 0;
  let bestUx: number = 0;
  let bestUz: number = 0;
  let bestDHdx: number = 0;
  let bestDHdz: number = 0;

  for (const { index: i } of entry.segments({ min: point, max: point })) {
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
    const gap = hypotBinary64(dx, dz);
    const dist = gap <= weldDistance(Math.max(Math.abs(qx), Math.abs(qz),
      Math.abs(a.x), Math.abs(a.z), Math.abs(b.x), Math.abs(b.z))) ? 0 : gap;
    if (dist < bestDist) {
      bestDist = dist;
      bestHeight = t === 1 ? bh : ah + t * (bh - ah);
      bestUx = dist > 0 ? dx / dist : 0;
      bestUz = dist > 0 ? dz / dist : 0;
      if (abLenSq > 0 && (dist === 0 || (t > 0 && t < 1))) {
        if (dist === 0) {
          bestUx = -abz / Math.sqrt(abLenSq);
          bestUz = abx / Math.sqrt(abLenSq);
        }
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

function segmentIntersections(
  ax: number,
  az: number,
  bx: number,
  bz: number,
  cx: number,
  cz: number,
  dx: number,
  dz: number,
): readonly { readonly t: number; readonly u: number; readonly x: number; readonly z: number }[] {
  const rX: number = bx - ax;
  const rZ: number = bz - az;
  const sX: number = dx - cx;
  const sZ: number = dz - cz;
  const denom: number = rX * sZ - rZ * sX;
  const qpX = cx - ax;
  const qpZ = cz - az;
  if (denom === 0) {
    // On a collinear overlap the difference in target height is affine.
    // Its extrema occur at the two ends of that interval.
    if (qpX * rZ !== qpZ * rX || qpX * sZ !== qpZ * sX) return [];
    const fraction = (x: number, z: number, vx: number, vz: number): number =>
      Math.abs(vx) > Math.abs(vz) ? x / vx : vz ? z / vz : x || z ? Infinity : 0;
    return [[ax, az], [bx, bz], [cx, cz], [dx, dz]].flatMap(([x, z]) => {
      const t = fraction(x! - ax, z! - az, rX, rZ);
      const u = fraction(x! - cx, z! - cz, sX, sZ);
      return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [{ t, u, x: x!, z: z! }] : [];
    });
  }
  const t = (qpX * sZ - qpZ * sX) / denom;
  const u = (qpX * rZ - qpZ * rX) / denom;
  if (t < 0 || t > 1 || u < 0 || u > 1) return [];
  return [{ t, u, x: ax + t * rX, z: az + t * rZ }];
}
