import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtPlane } from "./ISkirtPlane";
import { placeSkirtRing } from "./placeSkirtRing";
import { skirtSections } from "./skirtSections";

/**
 * A separating plane per quad. Choose its tilt from the two skin cuts,
 * then support the entire encircled triangle set, including between cuts.
 * The support of a clipped linear triangle occurs at an original vertex or
 * at the clip contour. One plane for all four corners bounds both triangles
 * throughout a linear step. This convex enclosure can refuse concave fits.
 */
export function skirtPlanes(
  cut: Skirt.ICut,
  waist: IAutoMovieVector3,
  wearer: IAutoMovieGarmentWearer,
  left: IAutoMovieVector3,
  clearance: number,
  p: Float64Array,
): ISkirtPlane[] | null {
  const { drops, topology } = cut;
  const columns: number = topology.rims[0]!.particles.length;
  const points: number[] = [];
  const sections: IAutoMovieVector2[][] | null =
    skirtSections(wearer, waist, [...drops, -clearance], points);
  if (!sections) return null;
  const top: IAutoMovieVector2[] = sections.pop()!;
  for (const [row, section] of sections.entries())
    if (!placeSkirtRing(cut, row, section, left, p) && row === 0) return null;
  for (const point of top) points.push(point.x, clearance, point.y);
  const planes: ISkirtPlane[] = [];
  for (let row: number = 1; row < drops.length; ++row)
    for (let j: number = 0; j < columns; ++j) {
      const a: number = (row - 1) * columns + j;
      const b: number = (row - 1) * columns + (j + 1) % columns;
      const corners: number[] = [a, b, a + columns, b + columns];
      // Horizontal normal to the average of the two oriented row chords.
      const dx: number = p[3 * b]! - p[3 * a]! + p[3 * (b + columns)]! - p[3 * (a + columns)]!;
      const dz: number = p[3 * b + 2]! - p[3 * a + 2]! +
        p[3 * (b + columns) + 2]! - p[3 * (a + columns) + 2]!;
      const chord: number = Math.hypot(dx, dz);
      const nx: number = -dz / chord;
      const nz: number = dx / chord;
      function radius(section: readonly IAutoMovieVector2[]): number {
        let r: number = -Infinity;
        for (const p of section) r = Math.max(r, nx * p.x + nz * p.y);
        return r;
      }
      const r0: number = radius(sections[row - 1]!);
      const r1: number = radius(sections[row]!);
      const slope: number = Number.isFinite(r0) && Number.isFinite(r1)
        ? (r1 - r0) / (drops[row]! - drops[row - 1]!) : 0;
      const norm: number = Math.hypot(1, slope);
      const x: number = nx / norm;
      const y: number = slope / norm;
      const z: number = nz / norm;
      let offset: number = -Infinity;
      for (let k: number = 0; k < points.length; k += 3)
        offset = Math.max(offset, x * points[k]! + y * points[k + 1]! + z * points[k + 2]!);
      if (!Number.isFinite(offset)) return null;
      planes.push({ x, y, z, offset, corners });
    }
  return planes;
}
