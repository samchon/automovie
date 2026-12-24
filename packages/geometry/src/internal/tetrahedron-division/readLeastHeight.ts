import type { CellMesh } from "./CellMesh";

/** The least height of the cells that a cut has made, in the rest shape, or `null` where it has made none. */
export function readLeastHeight(
  { cells, changed, origins }: CellMesh,
  rest: Float64Array,
  known: number,
): number | null {
  if (changed.size === 0) return null;
  const places: Float64Array = new Float64Array(3 * (known + origins.length));
  places.set(rest);
  for (const [made, own] of origins.entries())
    for (const [origin, weight] of own)
      for (
      let axis: number = 0;
      axis < 3;
      ++axis
    )
      places[3 * (known +
      made) +
      axis]! += weight * rest[3 * origin +
      axis]!;
  let least: number = Infinity;
  for (const cell of changed) {
    const corners: readonly number[] = cells.slice(4 * cell, 4 * cell + 4);
    // The greatest side has the least height over it.
    let area: number = 0, volume: number = 0;
    for (let left: number = 0; left < 4; ++left) {
      const [a, b, c]: readonly number[] = corners.filter(
        (_, corner) => corner !== left,
      );
      const [ux, uy, uz]: readonly [number, number, number] = arm(a!, b!), [vx, vy, vz]: readonly [number, number, number] = arm(a!, c!);
      const [nx, ny, nz]: readonly [number, number, number] = [
        uy * vz - uz * vy,
        uz * vx - ux * vz,
        ux * vy - uy * vx,
      ];
      const [px, py, pz]: readonly [number, number, number] = arm(
        a!,
        corners[left]!,
      );
      area = Math.max(area, Math.sqrt(nx * nx + ny * ny + nz * nz));
      volume = Math.max(volume, Math.abs(nx * px + ny * py + nz * pz));
    }
    least = Math.min(least, area > 0 ? volume / area : 0);
  }
  return least;

  function arm(from: number, to: number): readonly [number, number, number] {
    return [
      places[3 * to]! - places[3 * from]!,
      places[3 * to + 1]! - places[3 * from + 1]!,
      places[3 * to + 2]! - places[3 * from + 2]!,
    ];
  }
}
