import type {
  IAutoMovieHeightRule,
  IAutoMovieVector3,
  IAutoMovieWorldBounds,
} from "@automovie/interface";

import { prepareGroundAxes } from "../graded-ground/prepareGroundAxes";
import { prepareClipConvexPlan } from "../primitive-meshing/prepareClipConvexPlan";
import { planPieces } from "./planPieces";

/**
 * Find where boxes stand on a support, seen from above.
 *
 * Intersect with each piece of the actual support domain. This keeps narrow patches, edge
 * hits and rims without admitting a hole's interior. The support is divided at the first box.
 */
export function prepareSupportProbes(
  boundary: readonly IAutoMovieVector3[], holes: readonly (readonly IAutoMovieVector3[])[],
  rule?: IAutoMovieHeightRule,
): (box: IAutoMovieWorldBounds) => IAutoMovieVector3[] {
  let pieces: IAutoMovieVector3[][] | undefined;
  const grid = rule?.kind === "heightfield" ? {
    originX: rule.originX, originZ: rule.originZ, minX: 0, minZ: 0,
    maxX: rule.spacingX * (rule.columns - 1), maxZ: rule.spacingZ * (rule.rows - 1),
    cols: rule.columns, rows: rule.rows, heights: rule.samples, along: undefined,
  } : rule?.kind === "graded" && rule.relief.kind === "shaped" ? rule.relief.grid : undefined;
  const axes = grid && prepareGroundAxes({ x: grid.originX, z: grid.originZ }, grid.along);
  return ({ min, max }) => {
    pieces ??= planPieces([...boundary], holes.map((ring) => [...ring]));
    const clip = prepareClipConvexPlan([
        min,
        { x: max.x, y: min.y, z: min.z },
        max,
        { x: min.x, y: min.y, z: max.z },
    ]);
    if (!grid || !axes) return pieces.flatMap(clip);
    const dx = (grid.maxX - grid.minX) / (grid.cols - 1);
    const dz = (grid.maxZ - grid.minZ) / (grid.rows - 1);
    const probes: IAutoMovieVector3[] = [];
    for (const piece of pieces) {
      const clipped = clip(piece);
      if (!clipped.length) continue;
      probes.push(...clipped);
      const local = clipped.map((p) => {
        const q = axes.own(p.x, p.z);
        return { x: (q.x - grid.minX) / dx, z: (q.z - grid.minZ) / dz, y: 0 };
      });
      const xs = local.map((p) => p.x);
      const zs = local.map((p) => p.z);
      const endX = Math.min(grid.cols - 2, Math.floor(Math.max(...xs)));
      const endZ = Math.min(grid.rows - 2, Math.floor(Math.max(...zs)));
      const add = (u: number, v: number): void => {
        probes.push({ ...axes.world(grid.minX + u * dx, grid.minZ + v * dz), y: 0 });
      };
      // A bilinear cell has no strict interior maximum. On each clipped
      // edge its restriction is quadratic, with at most one interior maximum.
      for (let j = Math.max(0, Math.floor(Math.min(...zs))); j <= endZ; ++j)
        for (let i = Math.max(0, Math.floor(Math.min(...xs))); i <= endX; ++i) {
          const cell = prepareClipConvexPlan([
            { x: i, z: j, y: 0 }, { x: i + 1, z: j, y: 0 },
            { x: i + 1, z: j + 1, y: 0 }, { x: i, z: j + 1, y: 0 },
          ])(local);
          if (!cell.length) continue;
          const k = j * grid.cols + i;
          const h = grid.heights;
          const u = h[k + 1]! - h[k]!;
          const v = h[k + grid.cols]! - h[k]!;
          const mixed = h[k + grid.cols + 1]! - h[k + grid.cols]! - u;
          for (const [n, a] of cell.entries()) {
            add(a.x, a.z);
            const b = cell[(n + 1) % cell.length]!;
            const du = b.x - a.x;
            const dv = b.z - a.z;
            const quadratic = mixed * du * dv;
            if (quadratic >= 0) continue;
            const linear = du * (u + mixed * (a.z - j)) + dv * (v + mixed * (a.x - i));
            const t = -linear / (2 * quadratic);
            if (t > 0 && t < 1) add(a.x + t * du, a.z + t * dv);
          }
        }
    }
    return probes;
  };
}
