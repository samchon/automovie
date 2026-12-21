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
    const x0: number = Math.ceil(ax + Math.min(0, ux, vx));
    const x1: number = Math.floor(ax + Math.max(0, ux, vx));
    const y0: number = Math.ceil(ay + Math.min(0, uy, vy));
    const y1: number = Math.floor(ay + Math.max(0, uy, vy));
    for (let y: number = y0; y <= y1; ++y)
      for (let x: number = x0; x <= x1; ++x) {
        const s: number = ((x - ax) * vy - (y - ay) * vx) / area;
        const r: number = (ux * (y - ay) - uy * (x - ax)) / area;
        if (s >= 0 && r >= 0 && s + r <= 1) owners[y * size + x] = t;
      }
  }

  let edge: number[] = [];
  for (let y: number = 0, i: number = 0; y < size; ++y) {
    for (let x: number = 0; x < size; ++x, ++i) {
      if (owners[i]! < 0) continue;
      for (let k: number = 0; k < 8; ++k) {
        const nx: number = x + STEPS[2 * k]!;
        const ny: number = y + STEPS[2 * k + 1]!;
        if (nx >= 0 && ny >= 0 && nx < size && ny < size && owners[ny * size + nx]! < 0) {
          edge.push(i);
          break;
        }
      }
    }
  }
  for (let ring: number = 0; ring < RINGS; ++ring) {
    const next: number[] = [];
    // Straight neighbours lie nearer than diagonal ones, so they fill first.
    for (const [from, to] of [[0, 4], [4, 8]] as const)
      for (const i of edge) {
        const x: number = i % size;
        const y: number = (i - x) / size;
        for (let k: number = from; k < to; ++k) {
          const nx: number = x + STEPS[2 * k]!;
          const ny: number = y + STEPS[2 * k + 1]!;
          if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
          const n: number = ny * size + nx;
          if (owners[n]! >= 0) continue;
          owners[n] = owners[i]!;
          next.push(n);
        }
      }
    edge = next;
  }
  return owners;
}

/** Rings filled around a chart, the gutter `unwrapHumanSkin` leaves. */
const RINGS: number = 2;

const STEPS: readonly number[] = [
  1, 0, -1, 0, 0, 1, 0, -1, 1, 1, -1, 1, 1, -1, -1, -1,
];
