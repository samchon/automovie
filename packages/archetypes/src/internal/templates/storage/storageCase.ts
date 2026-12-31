import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IStorageSolid } from "./IStorageSolid";
import type { StorageCaseWall } from "./StorageCaseWall";
import type { StorageMaterial } from "./StorageMaterial";
import type { StorageMeasure } from "./StorageMeasure";
import type { StoragePoint } from "./StoragePoint";
import { storageBlock } from "./storageBlock";
import { storageMinus } from "./storageMinus";
import { storagePlus } from "./storagePlus";

/** Boards of a hollow upright case, keyed by side name. */
export function storageCase(
  material: StorageMaterial,
  low: StoragePoint,
  high: StoragePoint,
  wall: StorageMeasure,
  walls: readonly StorageCaseWall[],
  drawingFor?: (side: StorageCaseWall) => IAutoMoviePartLeaf["drawing"] | undefined,
): Record<string, IStorageSolid> {
  const has = (side: StorageCaseWall): boolean => walls.includes(side);
  const [west, floor, rear] = low;
  const [east, top, fore] = high;
  const right: StorageMeasure = has("right") ? storagePlus(west, wall) : west;
  const left: StorageMeasure = has("left") ? storageMinus(east, wall) : east;
  const back: StorageMeasure = has("back") ? storagePlus(rear, wall) : rear;
  const front: StorageMeasure = has("front") ? storageMinus(fore, wall) : fore;
  const corners: Readonly<Record<StorageCaseWall, readonly [StoragePoint, StoragePoint]>> = {
    left: [[left, floor, rear], high],
    right: [low, [right, top, fore]],
    back: [[right, floor, rear], [left, top, back]],
    front: [[right, floor, front], [left, top, fore]],
    bottom: [[right, floor, back], [left, storagePlus(floor, wall), front]],
    roof: [[right, storageMinus(top, wall), back], [left, top, front]],
  };
  const solids: Record<string, IStorageSolid> = {};
  for (const side of walls)
    solids[side] = storageBlock(material, ...corners[side], drawingFor?.(side));
  return solids;
}
