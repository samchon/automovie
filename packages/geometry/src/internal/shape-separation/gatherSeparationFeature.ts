import type { ISeparationCore } from "./ISeparationCore";
import { SEPARATION_RIM } from "./SEPARATION_RIM";

/**
 * Project the vertices that support a core along a direction onto two axes.
 *
 * Three or more vertices are a face, written in the order of its loop. The
 * caller's height tolerance is far below the size of the core, so at most one
 * face lies within it.
 *
 * A disc that leans moves them all to the furthest place of its rim. One that lies
 * square to the direction is a face of its own, written as the polygon in it of
 * {@link SEPARATION_RIM}, in the order of a loop seen from outside.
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
  local?: Float64Array,
): number {
  const { offsets, count, faces, starts, loops, disc } = core;
  const vertices = local ?? core.vertices;
  const support: Float64Array = local ?? offsets ?? vertices;
  let offU: number = shiftU, offV: number = shiftV;
  let most: number = -Infinity;
  for (let o: number = 0; o < 3 * count; o += 3)
    most =
      Math.max(most, support[o]! * x + support[o + 1]! * y + support[o + 2]! * z);
  if (disc !== null) {
    const { axis, radius } = disc;
    const along: number = axis[0]! * x + axis[1]! * y + axis[2]! * z;
    const px: number = x -
      along * axis[0]!, py: number = y -
      along * axis[1]!, pz: number = z -
      along * axis[2]!;
    const lean: number = Math.sqrt(px * px + py * py + pz * pz);
    if (2 * radius * lean <= slack) return sweepRim(radius);
    offU += radius * (ux * px + uy * py + uz * pz) / lean;
    offV += radius * (vx * px + vy * py + vz * pz) / lean;
  }
  let size: number = 0;
  for (let o: number = 0; o < 3 * count; o += 3) {
    if (
      support[o]! * x + support[o +
      1]! * y + support[o +
      2]! * z <
      most - slack
    )
      continue;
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
    const px: number = vertices[o]!, py: number = vertices[o +
      1]!, pz: number = vertices[o +
      2]!;
    out[2 * at] = ux * px + uy * py + uz * pz + offU;
    out[2 * at + 1] = vx * px + vy * py + vz * pz + offV;
  }

  /** For each direction around, the vertex furthest along it and the rim there. */
  function sweepRim(radius: number): number {
    const turn: number = (uy * vz - uz * vy) * x + (uz * vx - ux * vz) * y + (ux * vy - uy * vx) * z < 0
      ? -1
      : 1;
    const corners: number = SEPARATION_RIM.length / 2;
    for (let i: number = 0; i < corners; ++i) {
      const cosine: number = SEPARATION_RIM[2 *
        i]!, sine: number = turn *
        SEPARATION_RIM[2 * i +
        1]!;
      const wx: number = cosine * ux +
        sine * vx, wy: number = cosine * uy +
        sine * vy, wz: number = cosine * uz +
        sine * vz;
      let furthest: number = -Infinity, at: number = 0;
      for (let o: number = 0; o < 3 * count; o += 3) {
        if (
          support[o]! * x + support[o +
          1]! * y + support[o +
          2]! * z <
          most - slack
        )
          continue;
        const reach: number = support[o]! * wx +
          support[o +
          1]! * wy +
          support[o +
          2]! * wz;
        if (reach <= furthest) continue;
        furthest = reach;
        at = o;
      }
      put(at, i);
      out[2 * i]! += radius * cosine;
      out[2 * i + 1]! += radius * sine;
    }
    return corners;
  }
}
