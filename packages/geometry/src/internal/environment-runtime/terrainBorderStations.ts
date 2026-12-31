import type { IAutoMovieHeightRule, IAutoMovieVector3 } from "@automovie/interface";

import { prepareGroundAxes } from "../graded-ground/prepareGroundAxes";

/**
 * Find where a straight border meets the features that two height rules state: the lattice lines
 * of their grids, and the centre, both falloff edges and the vertices of their lines and beds.
 *
 * @returns Shares of the border in ascending order, with both of its ends.
 */
export function terrainBorderStations(
  start: IAutoMovieVector3, end: IAutoMovieVector3,
  a: IAutoMovieHeightRule, b: IAutoMovieHeightRule,
): number[] {
  const stations = new Set<number>([0, 1]);
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const square = dx * dx + dz * dz;
  function add(t: number): void {
    if (t > 0 && t < 1) stations.add(t);
  }
  function lattice(p: number, q: number, first: number, step: number, count: number): void {
    if (p === q) return;
    const low = Math.max(0, Math.ceil((Math.min(p, q) - first) / step));
    const high = Math.min(count - 1, Math.floor((Math.max(p, q) - first) / step));
    for (let i = low; i <= high; ++i) add((first + i * step - p) / (q - p));
  }
  for (const rule of [a, b]) {
    if (rule.kind === "heightfield") {
      lattice(start.x, end.x, rule.originX, rule.spacingX, rule.columns);
      lattice(start.z, end.z, rule.originZ, rule.spacingZ, rule.rows);
    }
    if (rule.kind !== "graded") continue;
    const grid = rule.relief.kind === "shaped" ? rule.relief.grid : undefined;
    const lines = rule.relief.kind === "shaped" ? rule.relief.lines : undefined;
    if (grid) {
      const axes = prepareGroundAxes({ x: grid.originX, z: grid.originZ }, grid.along);
      const p = axes.own(start.x, start.z);
      const q = axes.own(end.x, end.z);
      lattice(p.x, q.x, grid.minX, (grid.maxX - grid.minX) / (grid.cols - 1), grid.cols);
      lattice(p.z, q.z, grid.minZ, (grid.maxZ - grid.minZ) / (grid.rows - 1), grid.rows);
    }
    const profiles = [
      ...(lines ?? []), ...(rule.borderBlends ?? []),
      ...rule.beds.map((bed) => ({ points: bed.polygon, closed: true, falloffWidth: bed.margin })),
    ];
    for (const line of profiles) for (const [i, p] of line.points.entries()) {
      const x = p.x - start.x;
      const z = p.z - start.z;
      const offset = x * dz - z * dx;
      const radius = line.falloffWidth;
      if (offset * offset <= radius * radius * square) {
        const t = (x * dx + z * dz) / square;
        const reach = Math.sqrt(radius * radius * square - offset * offset) / square;
        add(t);
        add(t - reach);
        add(t + reach);
      }
      const q = line.points[i + 1] ?? (line.closed ? line.points[0] : undefined);
      if (!q) continue;
      const other = (q.x - start.x) * dz - (q.z - start.z) * dx;
      if (offset === other) continue;
      const sx = q.x - p.x;
      const sz = q.z - p.z;
      const length = Math.sqrt(sx * sx + sz * sz);
      if (!length) continue;
      // Intersect the centre and both sides of the finite strip. A line
      // crossing the edge need not have either endpoint near the edge.
      for (const width of radius ? [0, radius, -radius] : [0]) {
        const px = x - width * sz / length;
        const pz = z + width * sx / length;
        const u = (px * dz - pz * dx) / (offset - other);
        if (u >= 0 && u <= 1) add(((px + u * sx) * dx + (pz + u * sz) * dz) / square);
      }
    }
  }
  return [...stations].sort((x, y) => x - y);
}
