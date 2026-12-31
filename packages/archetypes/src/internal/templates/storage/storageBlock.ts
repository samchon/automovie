import type { IAutoMoviePartLeaf } from "@automovie/interface";

import type { IStorageSolid } from "./IStorageSolid";
import type { StorageMaterial } from "./StorageMaterial";
import type { StoragePoint } from "./StoragePoint";
import { storageBox } from "./storageBox";
import { storageMinus } from "./storageMinus";
import { storagePlus } from "./storagePlus";
import { storageTimes } from "./storageTimes";

/** A box solid specified by its lesser and greater opposite corners. */
export function storageBlock(
  material: StorageMaterial,
  low: StoragePoint,
  high: StoragePoint,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IStorageSolid {
  return storageBox(
    material,
    [
      storageMinus(high[0], low[0]),
      storageMinus(high[1], low[1]),
      storageMinus(high[2], low[2]),
    ],
    [
      storageTimes(0.5, storagePlus(low[0], high[0])),
      storageTimes(0.5, storagePlus(low[1], high[1])),
      storageTimes(0.5, storagePlus(low[2], high[2])),
    ],
    drawing,
  );
}
