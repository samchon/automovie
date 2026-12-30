import type { ProceduralSeed } from "./ProceduralSeed";
import { readProceduralCellRank } from "./readProceduralCellRank";

/** Read both distances together for public pairs and shared rank nodes. */
export function proceduralCells(
  seed: ProceduralSeed,
  layer: number,
  x: number,
  y: number,
  z: number,
): [number, number] {
  const pair: [number, number] = [0, 0];
  readProceduralCellRank(seed, layer, x, y, z, 2, pair);
  return pair;
}
