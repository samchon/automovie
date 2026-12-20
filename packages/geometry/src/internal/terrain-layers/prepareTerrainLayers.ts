import type { ITerrainLayer } from "./ITerrainLayer";

// O3DE 91a8255a28ee9a2782f229d27f71eac025310850, Gems/Terrain/Code/
// Source/TerrainSystem/TerrainSystem.cpp:28–55,583–613,1249–1258 and
// Tests/TerrainSystemTest.cpp:302–359. Select before evaluating a height
// rule. The same surface owns height, slope and finish. No default plane.
export function prepareTerrainLayers(
  layers: readonly ITerrainLayer[],
): (x: number, z: number) => number | null {
  const ids: Set<number> = new Set();
  const ordered: ITerrainLayer[] = [];
  for (const source of layers) {
    const entry: ITerrainLayer = { ...source };
    if (
      !Number.isSafeInteger(entry.id) ||
      ids.has(entry.id) ||
      !Number.isSafeInteger(entry.layer) ||
      !Number.isSafeInteger(entry.priority) ||
      (entry.surface !== null && !Number.isSafeInteger(entry.surface)) ||
      !Number.isFinite(entry.minX) || !Number.isFinite(entry.maxX) ||
      !Number.isFinite(entry.minZ) || !Number.isFinite(entry.maxZ) ||
      !(entry.minX < entry.maxX && entry.minZ < entry.maxZ)
    )
      throw new RangeError(`Invalid terrain layer at index ${ordered.length}`);
    ids.add(entry.id);
    ordered.push(entry);
  }
  ordered.sort(
    (a: ITerrainLayer, b: ITerrainLayer): number =>
      b.layer - a.layer || b.priority - a.priority || b.id - a.id,
  );
  return (x: number, z: number): number | null => {
    for (const area of ordered)
      if (area.minX <= x && x < area.maxX && area.minZ <= z && z < area.maxZ)
        return area.surface;
    return null;
  };
}
