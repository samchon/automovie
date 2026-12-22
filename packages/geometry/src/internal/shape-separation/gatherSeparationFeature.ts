import type { ISeparationCore } from "./ISeparationCore";

/**
 * Project the vertices that support a core along a direction onto two axes.
 *
 * Three or more vertices are a face, written in the order of its loop. The
 * caller's height tolerance is far below the size of the core, so at most one
 * face lies within it.
 *
 * @returns How many corners were written: one, two or a whole face.
 */
export function gatherSeparationFeature(
  core: ISeparationCore,
  x: number,
  y: number,
  z: number,
  slack: number,
  ux: number,
  uy: number,
  uz: number,
  shiftU: number,
  vx: number,
  vy: number,
  vz: number,
  shiftV: number,
  out: Float64Array,
): number {
  const { vertices, count, faces, starts, loops } = core;
  let most: number = -Infinity;
  for (let o: number = 0; o < 3 * count; o += 3)
    most = Math.max(most, vertices[o]! * x + vertices[o + 1]! * y + vertices[o + 2]! * z);
  let size: number = 0;
  for (let o: number = 0; o < 3 * count; o += 3) {
    if (vertices[o]! * x + vertices[o + 1]! * y + vertices[o + 2]! * z < most - slack) continue;
    if (size < 2) put(o, size);
    ++size;
  }
  if (size < 3) return size;
  let face: number = 0;
  let nearest: number = -Infinity;
  for (let f: number = 0; f < faces.length; f += 4) {
    const along: number = faces[f]! * x + faces[f + 1]! * y + faces[f + 2]! * z;
    if (along > nearest) {
      nearest = along;
      face = f / 4;
    }
  }
  const start: number = starts[face]!;
  const corners: number = starts[face + 1]! - start;
  for (let i: number = 0; i < corners; ++i) put(3 * loops[start + i]!, i);
  return corners;

  function put(o: number, at: number): void {
    const px: number = vertices[o]!, py: number = vertices[o + 1]!, pz: number = vertices[o + 2]!;
    out[2 * at] = ux * px + uy * py + uz * pz + shiftU;
    out[2 * at + 1] = vx * px + vy * py + vz * pz + shiftV;
  }
}
