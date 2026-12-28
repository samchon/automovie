import type { IHumanBrowSupport } from "./IHumanBrowSupport";
import type { IHumanBrowSurface } from "./IHumanBrowSurface";

/**
 * Set laid out hairs on the foremost skin, seen from the front.
 *
 * Every vertex is bound to the skin behind it and moved forward by its own stand.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the binding of a brow from the
 *   front
 * @reference [charbaby](https://github.com/directed-games/charbaby): the search for the skin
 *
 * @param surface Rest skin.
 * @param places Distance from the midline, height and stand of each vertex.
 * @param sign Side of the midline, 1 for the wearer's right.
 * @param front Depth of the eye's centre, metres.
 * @param breadth Width of the whole brow when the samples cover only part of it.
 * @returns The support. A vertex that no skin backs takes that of the nearest one.
 */
export function bindHumanBrowHairs(
  surface: Pick<IHumanBrowSurface, "indices" | "positions" | "ranges">,
  places: Float64Array,
  sign: number,
  front: number,
  breadth?: number,
): IHumanBrowSupport {
  const { positions, indices }: typeof surface = surface;
  const count: number = places.length / 3;
  if (!count) return {
    corners: new Uint32Array(), weights: new Float64Array(), offsets: new Float64Array(), missing: 0,
  };
  let left: number = Infinity;
  let right: number = -Infinity;
  let low: number = Infinity;
  let high: number = -Infinity;
  for (let i: number = 0; i < places.length; i += 3) {
    left = Math.min(left, places[i]!);
    right = Math.max(right, places[i]!);
    low = Math.min(low, places[i + 1]!);
    high = Math.max(high, places[i + 1]!);
  }
  const width: number = breadth ?? (right - left);
  // Every cell of the brow's box lists precomputed non-degenerate triangles that cross it.
  const stride: number = CELLS + 1;
  const cell: number = Math.max(right - left, high - low) / CELLS || 1;
  const invCell: number = 1 / cell;
  const levels: number = Math.floor((high - low) * invCell) + 1;
  const cells: number[][] = Array.from(
    { length: stride * levels },
    (): number[] => [],
  );
  const triA: number[] = [];
  const triB: number[] = [];
  const triC: number[] = [];
  const triAx: number[] = [];
  const triBx: number[] = [];
  const triCx: number[] = [];
  const triAy: number[] = [];
  const triAz: number[] = [];
  const triUz: number[] = [];
  const triUy: number[] = [];
  const triVz: number[] = [];
  const triVy: number[] = [];
  const triInvDet: number[] = [];
  const ranges = surface.ranges?.(low, high) ?? [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let offset: number = start; offset < stop; offset += 3) {
      const ia: number = indices[offset]!;
      const ib: number = indices[offset + 1]!;
      const ic: number = indices[offset + 2]!;
      const a: number = 3 * ia;
      const b: number = 3 * ib;
      const c: number = 3 * ic;
      const azRaw: number = positions[a + 2]!;
      const bzRaw: number = positions[b + 2]!;
      const czRaw: number = positions[c + 2]!;
      const az: number = sign * azRaw;
      const bz: number = sign * bzRaw;
      const cz: number = sign * czRaw;
      const from: number = Math.min(az, bz, cz);
      const to: number = Math.max(az, bz, cz);
      if (to < left || from > right) continue;
      const ay: number = positions[a + 1]!;
      const by: number = positions[b + 1]!;
      const cy: number = positions[c + 1]!;
      const under: number = Math.min(ay, by, cy);
      const over: number = Math.max(ay, by, cy);
      if (over < low || under > high) continue;
      const uz: number = bzRaw - azRaw;
      const uy: number = by - ay;
      const vz: number = czRaw - azRaw;
      const vy: number = cy - ay;
      const determinant: number = uz * vy - uy * vz;
      if (Math.abs(determinant) <= 1e-14) continue;
      const tri: number = triA.length;
      triA.push(ia);
      triB.push(ib);
      triC.push(ic);
      triAx.push(positions[a]!);
      triBx.push(positions[b]!);
      triCx.push(positions[c]!);
      triAy.push(ay);
      triAz.push(azRaw);
      triUz.push(uz);
      triUy.push(uy);
      triVz.push(vz);
      triVy.push(vy);
      triInvDet.push(1 / determinant);
      const yMin: number = Math.max(0, Math.floor((under - low) * invCell));
      const yMax: number = Math.min(levels - 1, Math.floor((over - low) * invCell));
      const zMin: number = Math.max(0, Math.floor((from - left) * invCell));
      const zMax: number = Math.min(CELLS, Math.floor((to - left) * invCell));
      for (let y: number = yMin; y <= yMax; ++y) {
        const rowOffset: number = stride * y;
        for (let z: number = zMin; z <= zMax; ++z)
          cells[rowOffset + z]!.push(tri);
      }
    }

  const corners: Uint32Array = new Uint32Array(3 * count);
  const weights: Float64Array = new Float64Array(3 * count);
  const offsets: Float64Array = new Float64Array(3 * count);
  const bare: number[] = [];
  const maxDepthDelta: number = 1.15 * width;
  for (let point: number = 0; point < count; ++point) {
    const px: number = places[3 * point]!;
    const y: number = places[3 * point + 1]!;
    const z: number = sign * px;
    const cy: number = Math.min(levels - 1, Math.max(0, Math.floor((y - low) * invCell)));
    const cz: number = Math.min(CELLS, Math.max(0, Math.floor((px - left) * invCell)));
    const at: number = stride * cy + cz;
    let foremost: number = -Infinity;
    const bucket: readonly number[] = cells[at]!;
    for (let k: number = 0; k < bucket.length; ++k) {
      const tri: number = bucket[k]!;
      const pz: number = z - triAz[tri]!;
      const py: number = y - triAy[tri]!;
      const invDet: number = triInvDet[tri]!;
      const r: number = (pz * triVy[tri]! - py * triVz[tri]!) * invDet;
      const s: number = (py * triUz[tri]! - pz * triUy[tri]!) * invDet;
      const t: number = 1 - r - s;
      if (t < -1e-7 || r < -1e-7 || s < -1e-7) continue;
      const depth: number = t * triAx[tri]! + r * triBx[tri]! + s * triCx[tri]!;
      if (
        depth <= foremost ||
        (width > 0 && Math.abs(depth - front) >= maxDepthDelta)
      )
        continue;
      foremost = depth;
      const first: number = t > 0 ? t : 0;
      const second: number = r > 0 ? r : 0;
      const third: number = s > 0 ? s : 0;
      const invTotal: number = 1 / (first + second + third);
      const out: number = 3 * point;
      corners[out] = triA[tri]!;
      corners[out + 1] = triB[tri]!;
      corners[out + 2] = triC[tri]!;
      weights[out] = first * invTotal;
      weights[out + 1] = second * invTotal;
      weights[out + 2] = third * invTotal;
    }
    if (foremost === -Infinity) bare.push(point);
    offsets[3 * point] = places[3 * point + 2]!;
  }
  if (bare.length > 0 && bare.length < count) {
    const isBare: Uint8Array = new Uint8Array(count);
    for (const point of bare) isBare[point] = 1;
    // Bucket bound points in the same 2D grid so bare vertices expand rings instead of scanning all vertices.
    const boundCells: number[][] = Array.from(
      { length: stride * levels },
      (): number[] => [],
    );
    for (let other: number = 0; other < count; ++other) {
      if (isBare[other]) continue;
      const cy: number = Math.min(levels - 1, Math.max(0, Math.floor((places[3 * other + 1]! - low) * invCell)));
      const cz: number = Math.min(CELLS, Math.max(0, Math.floor((places[3 * other]! - left) * invCell)));
      boundCells[stride * cy + cz]!.push(other);
    }
    const maxRing: number = Math.max(CELLS, levels - 1);
    for (const point of bare) {
      const px: number = places[3 * point]!;
      const py: number = places[3 * point + 1]!;
      const cy: number = Math.min(levels - 1, Math.max(0, Math.floor((py - low) * invCell)));
      const cz: number = Math.min(CELLS, Math.max(0, Math.floor((px - left) * invCell)));
      let nearest: number = 0;
      let least: number = Infinity;
      const checkCell = (y: number, z: number): void => {
        const list: readonly number[] = boundCells[stride * y + z]!;
        for (let k: number = 0; k < list.length; ++k) {
          const other: number = list[k]!;
          const dx: number = places[3 * other]! - px;
          const dy: number = places[3 * other + 1]! - py;
          const apart: number = dx * dx + dy * dy;
          if (apart < least || (apart === least && other < nearest)) {
            least = apart;
            nearest = other;
          }
        }
      };
      for (let ring: number = 0; ring <= maxRing; ++ring) {
        if (ring > 0) {
          const minDist: number = (ring - 1) * cell;
          if (minDist * minDist > least) break;
        }
        const zMin: number = Math.max(0, cz - ring);
        const zMax: number = Math.min(CELLS, cz + ring);
        if (ring === 0) {
          checkCell(cy, cz);
          continue;
        }
        if (cy - ring >= 0)
          for (let z: number = zMin; z <= zMax; ++z) checkCell(cy - ring, z);
        if (cy + ring < levels)
          for (let z: number = zMin; z <= zMax; ++z) checkCell(cy + ring, z);
        const sideMin: number = Math.max(0, cy - ring + 1);
        const sideMax: number = Math.min(levels - 1, cy + ring - 1);
        if (cz - ring >= 0)
          for (let y: number = sideMin; y <= sideMax; ++y) checkCell(y, cz - ring);
        if (cz + ring <= CELLS)
          for (let y: number = sideMin; y <= sideMax; ++y) checkCell(y, cz + ring);
      }
      corners.copyWithin(3 * point, 3 * nearest, 3 * nearest + 3);
      weights.copyWithin(3 * point, 3 * nearest, 3 * nearest + 3);
    }
  }
  return { corners, weights, offsets, missing: bare.length };
}

/** Cells along the brow. */
const CELLS: number = 48;
