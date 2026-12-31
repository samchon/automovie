import type { ISheetNet } from "./ISheetNet";
import { isSheetRim } from "./isSheetRim";
import { listSheetNeighbours } from "./listSheetNeighbours";

/** List the points joined to a point by an edge on the rim of a piece. A point inside a piece has none. */
export function listRimNeighbours(
  net: ISheetNet,
  point: number,
): readonly number[] {
  return listSheetNeighbours(net, point).filter((other: number): boolean =>
    isSheetRim(net, point, other),
  );
}
