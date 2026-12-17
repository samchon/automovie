import { AutoMovieCorePlanarHull } from "@automovie/core";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPlane } from "./ISkirtPlane";
import { placeSkirtRings } from "./placeSkirtRings";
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
  edges: readonly ISkirtEdge[],
  stretch: number,
  contours?: IAutoMovieVector2[][],
): ISkirtPlane[] | null {
  const { drops, topology } = cut;
  const columns: number = topology.rims[0]!.particles.length;
  // Every particle has a meridian path of sewn edges to the level band.
  // The accepted stretch bounds its depth by the length of that path.
  // No triangle can extend deeper than its deepest corner.
  const lengths: Float64Array = new Float64Array(columns);
  for (const { a, b, bend, rest } of edges)
    if (!bend && Math.abs(a - b) === columns) lengths[a % columns]! += rest;
  let reach: number = drops.at(-1)!;
  for (const length of lengths) reach = Math.max(reach, (1 + stretch) * length);
  const floor: number = reach + clearance;
  const points: number[] = [];
  // Sample the whole hanging span independently of tessellation, as in
  // Humanoit's skirt guide. Keep every mesh station and use all clipped
  // skin vertices below to certify extrema between the sampled planes.
  const guides = contours
    ? Array.from({ length: 31 }, (_, i) => drops.at(-1)! * (i + 1) / 32)
    : [];
  const sections: IAutoMovieVector2[][] | null =
    skirtSections(
      wearer,
      waist,
      [...drops, ...guides, floor, -clearance],
      points,
    );
  if (!sections) return null;
  const top: IAutoMovieVector2[] = sections.pop()!;
  const bottom: IAutoMovieVector2[] = sections.pop()!;
  if (!placeSkirtRings(cut, sections[0]!, left, p)) return null;
  if (contours) {
    const hull = AutoMovieCorePlanarHull.prepareVertices("y", "x");
    let previous: IAutoMovieVector2[] = [];
    let j: number = 0;
    for (const [row, drop] of drops.entries()) {
      const bank = previous.concat(sections[row]!);
      while (j < guides.length && guides[j]! <= drop) {
        for (const point of sections[drops.length + j]!) bank.push(point);
        ++j;
      }
      previous = hull(bank);
      contours.push(previous);
    }
  }
  for (const point of top) points.push(point.x, clearance, point.y);
  for (const point of bottom) points.push(point.x, -floor, point.y);
  const planes: ISkirtPlane[] = [];
  for (let row: number = 1; row < drops.length; ++row)
    for (let j: number = 0; j < columns; ++j) {
      const a: number = (row - 1) * columns + j;
      const b: number = (row - 1) * columns + (j + 1) % columns;
      const corners: number[] = [a, b, a + columns, b + columns];
      // Horizontal normal to the average of the two oriented row chords.
      const dx: number = p[3 *
        b]! - p[3 *
        a]! + p[3 *
        (b +
        columns)]! -
        p[3 *
        (a +
        columns)]!;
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
      let low: number = drops[row - 1]!;
      let high: number = drops[row]!;
      const target: number = (low + high) / 2;
      let lower: number = radius(sections[row - 1]!);
      let upper: number = radius(sections[row]!);
      let slope: number = 0;
      let offset: number = -Infinity;
      // Find the supporting chord over the requested depth. The
      // adjacent skin sections give a first chord, not a supporting
      // plane on a concavity. A more prominent point splits that
      // chord. Keep the side containing the requested depth, as in
      // a single-branch planar QuickHull. Each pivot lies strictly
      // above the old chord. Always certify against the full point set.
      for (let pivot: number = 0; pivot <= points.length; pivot += 3) {
        if (Number.isFinite(lower) && Number.isFinite(upper))
          slope = (upper - lower) / (high - low);
        offset = -Infinity;
        let selected: number = -1;
        for (let k: number = 0; k < points.length; k += 3) {
          const projection: number = nx * points[k]! +
            slope * points[k +
            1]! +
            nz * points[k +
            2]!;
          if (projection > offset) {
            offset = projection;
            selected = k;
          }
        }
        if (!Number.isFinite(offset)) return null;
        const depth: number = -points[selected + 1]!;
        if (!Number.isFinite(lower) || !Number.isFinite(upper) || depth === target ||
            depth === low || depth === high) break;
        const value: number = nx * points[selected]! +
          nz * points[selected +
          2]!;
        // A comparison against both endpoints in binary64 may repeat
        // a collinear pivot. Discard the refinement, never the bound.
        const scale: number = Math.abs(lower) + Math.abs(upper) +
          Math.abs(slope) * (Math.abs(low) + Math.abs(high));
        if (offset <= Math.max(lower - slope * low, upper - slope * high) +
            16 * Number.EPSILON * scale) break;
        if (depth < target) {
          low = depth;
          lower = value;
        } else {
          high = depth;
          upper = value;
        }
      }
      const norm: number = Math.hypot(1, slope);
      const x: number = nx / norm;
      const y: number = slope / norm;
      const z: number = nz / norm;
      offset /= norm;
      planes.push({ x, y, z, offset, corners });
    }
  return planes;
}
