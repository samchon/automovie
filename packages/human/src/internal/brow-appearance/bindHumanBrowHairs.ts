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
  // Every cell of the brow's box lists the triangles that cross it.
  const cell: number = Math.max(right - left, high - low) / CELLS || 1;
  const levels: number = Math.floor((high - low) / cell) + 1;
  const cells: number[][] = Array.from(
    { length: (CELLS + 1) * levels },
    (): number[] => [],
  );
  const ranges = surface.ranges?.(low, high) ?? [[0, indices.length] as const];
  for (const [start, stop] of ranges)
    for (let offset: number = start; offset < stop; offset += 3) {
      const a: number = 3 * indices[offset]!;
      const b: number = 3 * indices[offset + 1]!;
      const c: number = 3 * indices[offset + 2]!;
      const az: number = sign * positions[a + 2]!;
      const bz: number = sign * positions[b + 2]!;
      const cz: number = sign * positions[c + 2]!;
      const from: number = Math.min(az, bz, cz);
      const to: number = Math.max(az, bz, cz);
      if (to < left || from > right) continue;
      const under: number = Math.min(
        positions[a + 1]!,
        positions[b + 1]!,
        positions[c + 1]!,
      );
      const over: number = Math.max(
        positions[a + 1]!,
        positions[b + 1]!,
        positions[c + 1]!,
      );
      if (over < low || under > high) continue;
      for (
        let y: number = Math.max(0, Math.floor((under - low) / cell));
        y <= Math.min(levels - 1, (over - low) / cell);
        ++y
      )
        for (
          let z: number = Math.max(0, Math.floor((from - left) / cell));
          z <= Math.min(CELLS, (to - left) / cell);
          ++z
        )
          cells[(CELLS + 1) * y + z]!.push(offset);
    }

  const corners: Uint32Array = new Uint32Array(3 * count);
  const weights: Float64Array = new Float64Array(3 * count);
  const offsets: Float64Array = new Float64Array(3 * count);
  const bare: number[] = [];
  for (let point: number = 0; point < count; ++point) {
    const z: number = sign * places[3 * point]!;
    const y: number = places[3 * point + 1]!;
    const at: number = (CELLS +
      1) * Math.floor((y - low) / cell) +
      Math.floor((places[3 * point]! - left) / cell);
    let foremost: number = -Infinity;
    for (const offset of cells[at]!) {
      const a: number = 3 * indices[offset]!;
      const b: number = 3 * indices[offset + 1]!;
      const c: number = 3 * indices[offset + 2]!;
      const uz: number = positions[b + 2]! - positions[a + 2]!;
      const uy: number = positions[b + 1]! - positions[a + 1]!;
      const vz: number = positions[c + 2]! - positions[a + 2]!;
      const vy: number = positions[c + 1]! - positions[a + 1]!;
      const pz: number = z - positions[a + 2]!;
      const py: number = y - positions[a + 1]!;
      const determinant: number = uz * vy - uy * vz;
      if (Math.abs(determinant) <= 1e-14) continue;
      const r: number = (pz * vy - py * vz) / determinant;
      const s: number = (py * uz - pz * uy) / determinant;
      if (Math.min(1 - r - s, r, s) < -1e-7) continue;
      const depth: number = (1 -
        r -
        s) * positions[a]! +
        r * positions[b]! +
        s * positions[c]!;
      if (
        depth <= foremost ||
        (width > 0 &&
        Math.abs(depth - front) >= 1.15 * width)
      )
        continue;
      foremost = depth;
      const first: number = Math.max(0, 1 - r - s);
      const total: number = first + Math.max(0, r) + Math.max(0, s);
      corners.set([a / 3, b / 3, c / 3], 3 * point);
      weights.set(
        [first / total, Math.max(0, r) / total, Math.max(0, s) / total],
        3 * point,
      );
    }
    if (foremost === -Infinity) bare.push(point);
    offsets[3 * point] = places[3 * point + 2]!;
  }
  if (bare.length > 0 && bare.length < count) {
    const lost: Set<number> = new Set(bare);
    for (const point of bare) {
      let nearest: number = 0;
      let least: number = Infinity;
      for (let other: number = 0; other < count; ++other) {
        if (lost.has(other)) continue;
        const dx: number = places[3 * other]! - places[3 * point]!;
        const dy: number = places[3 * other + 1]! - places[3 * point + 1]!;
        const apart: number = dx * dx + dy * dy;
        if (apart >= least) continue;
        least = apart;
        nearest = other;
      }
      corners.copyWithin(3 * point, 3 * nearest, 3 * nearest + 3);
      weights.copyWithin(3 * point, 3 * nearest, 3 * nearest + 3);
    }
  }
  return { corners, weights, offsets, missing: bare.length };
}

/** Cells along the brow. */
const CELLS: number = 48;
