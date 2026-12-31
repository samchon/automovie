import type { ISheetNet } from "./ISheetNet";

/** List the points joined to a point by an edge, of all pieces or of one. */
export function listSheetNeighbours(
  net: Pick<ISheetNet, "cells" | "around">,
  point: number,
  piece?: number,
): readonly number[] {
  const beside: Set<number> = new Set();
  for (const cell of net.around(point)) {
    const own: ISheetNet.ICell = net.cells[cell]!;
    if (piece !== undefined && own.piece !== piece) continue;
    for (const corner of own.corners) beside.add(corner);
  }
  beside.delete(point);
  return [...beside];
}
