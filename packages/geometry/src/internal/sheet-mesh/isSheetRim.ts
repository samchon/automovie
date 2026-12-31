import type { ISheetNet } from "./ISheetNet";

/** Whether an edge lies on the rim of a piece: on the outline of the sheet or on a seam. */
export function isSheetRim(
  net: Pick<ISheetNet, "cells" | "on">,
  a: number,
  b: number,
): boolean {
  const [first, second, ...more]: readonly number[] = net.on(a, b);
  return (
    first === undefined ||
    second === undefined ||
    more.length > 0 ||
    net.cells[first]!.piece !== net.cells[second]!.piece
  );
}
