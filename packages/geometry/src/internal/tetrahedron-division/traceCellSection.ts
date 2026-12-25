import { CELL_CUT_HEIGHT } from "./CELL_CUT_HEIGHT";
import type { CellMesh } from "./CellMesh";

/**
 * Write the heights of the corners at which the surface of a cut goes through a cell, five numbers each: its corners on the surface, and a
 * place on each side whose ends lie on both sides of it.
 *
 * @returns How many there are. Fewer than three make no area.
 */
export function traceCellSection(
  { cells, heights }: CellMesh,
  cell: number,
  out: number[],
): number {
  out.length = 0;
  for (let one: number = 4 * cell; one < 4 * cell + 4; ++one) {
    const a: number = 5 * cells[one]!;
    const high: number = heights[a + CELL_CUT_HEIGHT.Surface]!;
    if (high === 0) {
      for (let k: number = 0; k < 5; ++k) out.push(heights[a + k]!);
      continue;
    }
    for (let other: number = one + 1; other < 4 * cell + 4; ++other) {
      const b: number = 5 * cells[other]!;
      const low: number = heights[b + CELL_CUT_HEIGHT.Surface]!;
      if (high * low >= 0) continue;
      const share: number = high / (high - low);
      for (let k: number = 0; k < 5; ++k)
        out.push((1 - share) * heights[a + k]! + share * heights[b + k]!);
    }
  }
  return out.length / 5;
}
