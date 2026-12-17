import type { AutoMovieExport } from "../../../export";
import type { IShapeSupport } from "./IShapeSupport";
import { findShapeRow } from "./findShapeRow";

/** Visit projected sparse rows in ascending part vertex order, even across seams. */
export function visitShapeRows(
  vertices: Uint32Array,
  deltas: readonly AutoMovieExport.IShapeDelta[],
  support: IShapeSupport | undefined,
  visit: (slot: number, local: number, row: number) => void,
): void {
  if (support) {
    const { offsets, slots, rows } = support;
    for (let local: number = 0; local < vertices.length; ++local) {
      const master: number = vertices[local]!;
      for (let at: number = offsets[master]!; at < offsets[master + 1]!; ++at)
        visit(slots[at]!, local, rows[at]!);
    }
    return;
  }
  // A small region should not require workspace proportional to the master.
  for (const [slot, delta] of deltas.entries()) {
    if (!delta.indices?.length) continue;
    for (let local: number = 0; local < vertices.length; ++local) {
      const row: number = findShapeRow(delta.indices, vertices[local]!);
      if (row >= 0) visit(slot, local, row);
    }
  }
}
