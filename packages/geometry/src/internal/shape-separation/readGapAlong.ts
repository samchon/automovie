import type { ISeparationCore } from "./ISeparationCore";
import type { ISeparationWorkspace } from "./ISeparationWorkspace";

/**
 * Read the gap that two cores leave between them along a unit direction in A's frame,
 * without their radii: from the furthest place of A to the nearest one of B.
 *
 * The greatest gap over all directions is the distance, or less than 0 the shortest
 * way out.
 *
 * Reads `work.relative` and `work.tilt`, and writes the point of the difference that
 * supports it to `work.corner`.
 */
export function readGapAlong(
  a: ISeparationCore,
  b: ISeparationCore,
  { relative: m, tilt, corner }: ISeparationWorkspace,
  x: number,
  y: number,
  z: number,
): number {
  const va: Float64Array = a.vertices, vb: Float64Array = b.vertices;
  let most: number = -Infinity, at: number = 0;
  for (let o: number = 0; o < 3 * a.count; o += 3) {
    const along: number = va[o]! * x + va[o + 1]! * y + va[o + 2]! * z;
    if (along <= most) continue;
    most = along;
    at = o;
  }
  const lx: number = m[0]! * x +
    m[3]! * y +
    m[6]! * z, ly: number = m[1]! * x +
    m[4]! * y +
    m[7]! * z, lz: number = m[2]! * x +
    m[5]! * y +
    m[8]! * z;
  let least: number = Infinity, to: number = 0;
  for (let o: number = 0; o < 3 * b.count; o += 3) {
    const along: number = vb[o]! * lx + vb[o + 1]! * ly + vb[o + 2]! * lz;
    if (along >= least) continue;
    least = along;
    to = o;
  }
  const px: number = vb[to]!, py: number = vb[to +
    1]!, pz: number = vb[to +
    2]!;
  corner[0] = va[at]! - (m[0]! * px + m[1]! * py + m[2]! * pz + m[9]!);
  corner[1] = va[at + 1]! - (m[3]! * px + m[4]! * py + m[5]! * pz + m[10]!);
  corner[2] = va[at + 2]! - (m[6]! * px + m[7]! * py + m[8]! * pz + m[11]!);
  let gap: number = -(corner[0] * x + corner[1] * y + corner[2] * z);
  if (a.disc !== null) gap -= a.disc.radius * lean(a.disc.axis);
  if (b.disc !== null) gap -= b.disc.radius * lean(tilt);
  return gap;

  /** Sine between the direction and the axis of a disc. */
  function lean(axis: Float64Array): number {
    const cx: number = y * axis[2]! -
      z * axis[1]!, cy: number = z * axis[0]! -
      x * axis[2]!, cz: number = x * axis[1]! -
      y * axis[0]!;
    return Math.sqrt(cx * cx + cy * cy + cz * cz);
  }
}
