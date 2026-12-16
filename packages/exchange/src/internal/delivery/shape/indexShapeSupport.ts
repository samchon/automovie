import type { AutoMovieExport } from "../../../export";
import type { IShapeSupport } from "./IShapeSupport";

/**
 * Group a sparse master's target rows by source vertex once across regions.
 * Prefix ends serve as insertion cursors. When all rows have been inserted
 * backwards each cursor points at the beginning of its vertex's run.
 */
export function indexShapeSupport(
  size: number,
  deltas: readonly AutoMovieExport.IShapeDelta[],
  entries: number,
): IShapeSupport {
  const offsets: Uint32Array = new Uint32Array(size + 1);
  for (const delta of deltas)
    if (delta.indices)
      for (const vertex of delta.indices) ++offsets[vertex]!;
  for (let i: number = 1; i <= size; ++i) offsets[i]! += offsets[i - 1]!;
  const slots: Uint32Array = new Uint32Array(entries);
  const rows: Uint32Array = new Uint32Array(entries);
  for (const [slot, delta] of deltas.entries()) {
    if (!delta.indices) continue;
    for (let row: number = 0; row < delta.indices.length; ++row) {
      const index: number = --offsets[delta.indices[row]!]!;
      slots[index] = slot;
      rows[index] = row;
    }
  }
  return { offsets, slots, rows };
}
