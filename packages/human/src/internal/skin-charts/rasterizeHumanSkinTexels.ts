import type { IHumanSkinUnwrap } from "./IHumanSkinUnwrap";

/**
 * Find the triangle every image texel belongs to.
 *
 * A texel belongs to a triangle that holds its centre. Two rings of empty
 * texels around each chart then take the triangle of their nearest filled
 * neighbour, so bilinear filtering at a chart's edge and a difference across
 * it read the same surface continued. That fills the chart's whole gutter and
 * nothing else.
 *
 * @returns Triangle number per texel in row order, or minus one.
 */
export function rasterizeHumanSkinTexels(
  unwrap: Pick<IHumanSkinUnwrap, "indices" | "size" | "uvs">,
): Int32Array {
  const { size, indices, uvs }: typeof unwrap = unwrap;
  const owners: Int32Array = new Int32Array(size * size).fill(-1);
  const triCount: number = indices.length / 3;
  for (let t: number = 0, tri: number = 0; t < triCount; ++t, tri += 3) {
    const a: number = 2 * indices[tri]!;
    const b: number = 2 * indices[tri + 1]!;
    const c: number = 2 * indices[tri + 2]!;
    const ax: number = uvs[a]! * size - 0.5;
    const ay: number = uvs[a + 1]! * size - 0.5;
    const ux: number = uvs[b]! * size - 0.5 - ax;
    const uy: number = uvs[b + 1]! * size - 0.5 - ay;
    const vx: number = uvs[c]! * size - 0.5 - ax;
    const vy: number = uvs[c + 1]! * size - 0.5 - ay;
    const area: number = ux * vy - uy * vx;
    if (area === 0) continue;
    const x0: number = Math.max(0, Math.ceil(ax + Math.min(0, ux, vx)));
    const x1: number = Math.min(size - 1, Math.floor(ax + Math.max(0, ux, vx)));
    const y0: number = Math.max(0, Math.ceil(ay + Math.min(0, uy, vy)));
    const y1: number = Math.min(size - 1, Math.floor(ay + Math.max(0, uy, vy)));
    if (area > 0) {
      for (let y: number = y0; y <= y1; ++y) {
        const row: number = y * size;
        const dy: number = y - ay;
        const dyVx: number = dy * vx;
        const uxDy: number = ux * dy;
        for (let x: number = x0; x <= x1; ++x) {
          const dx: number = x - ax;
          const sNum: number = dx * vy - dyVx;
          if (sNum < 0) continue;
          const rNum: number = uxDy - uy * dx;
          if (rNum >= 0 && sNum + rNum <= area) owners[row + x] = t;
        }
      }
    } else {
      for (let y: number = y0; y <= y1; ++y) {
        const row: number = y * size;
        const dy: number = y - ay;
        const dyVx: number = dy * vx;
        const uxDy: number = ux * dy;
        for (let x: number = x0; x <= x1; ++x) {
          const dx: number = x - ax;
          const sNum: number = dx * vy - dyVx;
          if (sNum > 0) continue;
          const rNum: number = uxDy - uy * dx;
          if (rNum <= 0 && sNum + rNum >= area) owners[row + x] = t;
        }
      }
    }
  }

  let edge: number[] = [];
  const last: number = size - 1;
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    const hasUp: boolean = y > 0;
    const hasDown: boolean = y < last;
    for (let x: number = 0; x < size; ++x, ++i) {
      if (owners[i]! < 0) continue;
      const hasLeft: boolean = x > 0;
      const hasRight: boolean = x < last;
      if (
        (hasRight && owners[i + 1]! < 0) ||
        (hasLeft && owners[i - 1]! < 0) ||
        (hasDown && owners[i + size]! < 0) ||
        (hasUp && owners[i - size]! < 0) ||
        (hasRight && hasDown && owners[i + size + 1]! < 0) ||
        (hasLeft && hasDown && owners[i + size - 1]! < 0) ||
        (hasRight && hasUp && owners[i - size + 1]! < 0) ||
        (hasLeft && hasUp && owners[i - size - 1]! < 0)
      )
        edge.push(i);
    }
  }
  for (let ring: number = 0; ring < RINGS; ++ring) {
    const next: number[] = [];
    // Straight neighbours lie nearer than diagonal ones, so they fill first.
    for (let idx: number = 0; idx < edge.length; ++idx) {
      const i: number = edge[idx]!;
      const y: number = (i / size) | 0;
      const x: number = i - y * size;
      const owner: number = owners[i]!;
      if (x < last && owners[i + 1]! < 0) {
        owners[i + 1] = owner;
        next.push(i + 1);
      }
      if (x > 0 && owners[i - 1]! < 0) {
        owners[i - 1] = owner;
        next.push(i - 1);
      }
      if (y < last && owners[i + size]! < 0) {
        owners[i + size] = owner;
        next.push(i + size);
      }
      if (y > 0 && owners[i - size]! < 0) {
        owners[i - size] = owner;
        next.push(i - size);
      }
    }
    for (let idx: number = 0; idx < edge.length; ++idx) {
      const i: number = edge[idx]!;
      const y: number = (i / size) | 0;
      const x: number = i - y * size;
      const owner: number = owners[i]!;
      if (x < last && y < last && owners[i + size + 1]! < 0) {
        owners[i + size + 1] = owner;
        next.push(i + size + 1);
      }
      if (x > 0 && y < last && owners[i + size - 1]! < 0) {
        owners[i + size - 1] = owner;
        next.push(i + size - 1);
      }
      if (x < last && y > 0 && owners[i - size + 1]! < 0) {
        owners[i - size + 1] = owner;
        next.push(i - size + 1);
      }
      if (x > 0 && y > 0 && owners[i - size - 1]! < 0) {
        owners[i - size - 1] = owner;
        next.push(i - size - 1);
      }
    }
    edge = next;
  }
  return owners;
}

/** Rings filled around a chart, the gutter `unwrapHumanSkin` leaves. */
const RINGS: number = 2;
