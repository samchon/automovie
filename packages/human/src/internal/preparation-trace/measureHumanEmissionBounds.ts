import type { IAutoMovieConstructionRealization } from "@automovie/interface";

import type { IHumanEmissionBounds } from "./IHumanEmissionBounds";

/**
 * Compare the realized slots and the indexed surface before preparation.
 * A clipped row can change normalization even when it never enters the skin.
 */
export function measureHumanEmissionBounds(
  mesh: IAutoMovieConstructionRealization.IMesh,
): IHumanEmissionBounds {
  const vertices: number = mesh.positions.length / 3;
  const referenced: Uint8Array = new Uint8Array(vertices);
  for (const vertex of mesh.indices) referenced[vertex] = 1;

  function bounds(): [number, number] {
    return [Infinity, -Infinity];
  }
  function include(range: [number, number], value: number): void {
    range[0] = Math.min(range[0], value);
    range[1] = Math.max(range[1], value);
  }
  const positions: [number, number][] = [bounds(), bounds(), bounds()];
  const activePositions: [number, number][] = [bounds(), bounds(), bounds()];
  const charts: [number, number][] = mesh.owners.map(bounds);
  const activeCharts: [number, number][] = mesh.owners.map(bounds);
  let active: number = 0;
  for (let v: number = 0; v < vertices; ++v) {
    const used: boolean = referenced[v] === 1;
    if (used) ++active;
    for (let axis: number = 0; axis < 3; ++axis) {
      const x: number = mesh.positions[3 * v + axis]!;
      include(positions[axis]!, x);
      if (used) include(activePositions[axis]!, x);
    }
    const owner: number = mesh.coordinates[3 * v]!;
    const value: number = mesh.coordinates[3 * v + 1]!;
    include(charts[owner]!, value);
    if (used) include(activeCharts[owner]!, value);
  }
  const changedOwners: string[] = mesh.owners.filter(
    (_: string, index: number): boolean =>
      charts[index]![0] !== activeCharts[index]![0] ||
      charts[index]![1] !== activeCharts[index]![1],
  );
  return { vertices, active, positions, activePositions, changedOwners };
}
