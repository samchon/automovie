import { AutoMovieCoreGarmentSeams } from "@automovie/core";
import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISkirtEdge } from "./ISkirtEdge";
import type { ISkirtPlane } from "./ISkirtPlane";

/**
 * Keep the widest upper support on each descending meridian. Intersect
 * the ray with the offset section's supporting half-spaces. These limits
 * guide placement only and never support a free fold at equilibrium.
 */
export function arrangeSkirtEnvelope(
  p: Float64Array,
  columns: number,
  sections: readonly (readonly IAutoMovieVector2[])[],
  edges: readonly ISkirtEdge[],
  planes: readonly ISkirtPlane[],
  margin: number,
  stretch: number,
  iterations: number,
): void {
  const above = new Float64Array(columns);
  for (const [row, section] of sections.entries()) {
    if (section.length < 3) continue;
    for (let column: number = 0; column < columns; ++column) {
      const i = 3 * (row * columns + column);
      const r = Math.hypot(p[i]!, p[i + 2]!);
      const x = p[i]! / r;
      const z = p[i + 2]! / r;
      let support: number = Infinity;
      for (const [k, a] of section.entries()) {
        const b = section[(k + 1) % section.length]!;
        const nx = a.y - b.y;
        const nz = b.x - a.x;
        const dot = x * nx + z * nz;
        if (dot > 0) support = Math.min(support,
          (nx * a.x + nz * a.y + margin * Math.hypot(nx, nz)) / dot);
      }
      if (Number.isFinite(support))
        above[column] = Math.max(above[column]!, support);
      if (row && above[column]! > r) {
        p[i] = x * above[column]!;
        p[i + 2] = z * above[column]!;
      }
    }
  }
  const { root, distance } = AutoMovieCoreGarmentSeams.tethers(
    p.length / 3,
    edges,
    (i) => i < columns,
  );
  // Project only an overlong tether. A slack one may buckle freely.
  for (let pass: number = 0; pass < iterations; ++pass) {
    let changed = false;
    for (let vertex: number = columns; vertex < root.length; ++vertex) {
      const i = 3 * vertex;
      const j = 3 * root[vertex]!;
      if (j < 0) continue;
      const length = Math.hypot(
        p[i]! - p[j]!,
        p[i + 1]! - p[j + 1]!,
        p[i + 2]! - p[j + 2]!,
      );
      const limit = (1 + stretch) * distance[vertex]!;
      if (length <= limit) continue;
      changed = true;
      for (let k: number = 0; k < 3; ++k)
        p[i + k] = p[j + k]! + limit / length * (p[i + k]! - p[j + k]!);
    }
    if (!changed) break;
    for (const { x, y, z, offset, corners } of planes)
      for (const v of corners) {
        if (v < columns) continue;
        const i = 3 * v;
        const push = offset + margin -
          x * p[i]! -
          y * p[i +
          1]! -
          z * p[i +
          2]!;
        if (push > 0) {
          p[i]! += x * push;
          p[i + 1]! += y * push;
          p[i + 2]! += z * push;
        }
      }
  }
}
