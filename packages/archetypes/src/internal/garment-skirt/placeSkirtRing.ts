import { AutoMovieCorePlanarHull } from "@automovie/core";
import type { IAutoMovieVector2, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";

/**
 * Walk the convex skin tape from the front sagittal crossing toward the left hip.
 * Distribute the row's ease uniformly by arclength before applying clearance.
 * Keep the circular arrangement below an absent or off-axis section.
 */
export function placeSkirtRing(
  cut: Skirt.ICut,
  row: number,
  section: readonly IAutoMovieVector2[],
  left: IAutoMovieVector3,
  p: Float64Array,
): boolean {
  const columns: number = cut.topology.rims[0]!.particles.length;
  const start: number = row * columns;
  if (section.length < 3) return false;
  let first: number = -1;
  let offset: number = 0;
  for (const [i, a] of section.entries()) {
    const b: IAutoMovieVector2 = section[(i + 1) % section.length]!;
    if (!(a.y * b.x - a.x * b.y > 0)) return false;
    const from: number = a.x * left.x + a.y * left.z;
    const to: number = b.x * left.x + b.y * left.z;
    if (from <= 0 && to > 0) {
      first = i;
      offset = -from / (to - from) * Math.hypot(b.x - a.x, b.y - a.y);
    }
  }
  if (first < 0) return false;
  const perimeter: number = AutoMovieCorePlanarHull.prepareBoundaryLength("x", "y")(section);
  const scale: number = cut.circumferences[row]! / perimeter;
  let distance: number = -offset;
  let column: number = 0;
  for (let i: number = 0; i <= section.length && column < columns; ++i) {
    const a: IAutoMovieVector2 = section[(first + i) % section.length]!;
    const b: IAutoMovieVector2 = section[(first + i + 1) % section.length]!;
    const length: number = Math.hypot(b.x - a.x, b.y - a.y);
    while (column < columns) {
      const k: number = start + column;
      const arc: number = perimeter * cut.angles[k]! / (2 * Math.PI);
      if (arc > distance + length) break;
      const u: number = (arc - distance) / length;
      p[3 * k] = scale * (a.x + u * (b.x - a.x));
      p[3 * k + 2] = scale * (a.y + u * (b.y - a.y));
      ++column;
    }
    distance += length;
  }
  return column === columns;
}
