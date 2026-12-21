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
export function rasterizeHumanSkinTexels(unwrap: IHumanSkinUnwrap): Int32Array {
  const { size, indices, uvs }: IHumanSkinUnwrap = unwrap;
  const owners: Int32Array = new Int32Array(size * size).fill(-1);
  for (let t: number = 0; t < indices.length / 3; ++t) {
    const a: number = 2 * indices[3 * t]!;
    const b: number = 2 * indices[3 * t + 1]!;
    const c: number = 2 * indices[3 * t + 2]!;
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
    for (let y: number = y0; y <= y1; ++y) {
      const row: number = y * size;
      const dy: number = y - ay;
      const dyVx: number = dy * vx;
      const uxDy: number = ux * dy;
      for (let x: number = x0; x <= x1; ++x) {
        const dx: number = x - ax;
        const s: number = (dx * vy - dyVx) / area;
        const r: number = (uxDy - uy * dx) / area;
        if (s >= 0 && r >= 0 && s + r <= 1) owners[row + x] = t;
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
    for (const [from, to] of RING_PASSES)
      for (let idx: number = 0; idx < edge.length; ++idx) {
        const i: number = edge[idx]!;
        const x: number = i % size;
        const y: number = (i - x) / size;
        const owner: number = owners[i]!;
        for (let k: number = from; k < to; ++k) {
          const nx: number = x + STEPS[2 * k]!;
          const ny: number = y + STEPS[2 * k + 1]!;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const n: number = ny * size + nx;
          if (owners[n]! >= 0) continue;
          owners[n] = owner;
          next.push(n);
        }
      }
    edge = next;
  }
  return owners;
}

/** Rings filled around a chart, the gutter `unwrapHumanSkin` leaves. */
const RINGS: number = 2;

const RING_PASSES: readonly (readonly [number, number])[] = [
  [0, 4],
  [4, 8],
];

const STEPS: readonly number[] = [
  1, 0, -1, 0, 0, 1, 0, -1, 1, 1, -1, 1, 1, -1, -1, -1,
];
