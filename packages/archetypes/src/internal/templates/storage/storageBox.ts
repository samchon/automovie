import type { IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { IStorageSolid } from "./IStorageSolid";
import { STORAGE_BOARD_FINISH } from "./STORAGE_BOARD_FINISH";
import type { StorageMaterial } from "./StorageMaterial";
import type { StorageMeasure } from "./StorageMeasure";
import type { StoragePoint } from "./StoragePoint";
import { originPort } from "./originPort";

/** A centred box solid in a member's common rest frame. */
export function storageBox(
  material: StorageMaterial,
  size: readonly [StorageMeasure, StorageMeasure, StorageMeasure],
  at: StoragePoint,
  drawing?: IAutoMoviePartLeaf["drawing"],
): IStorageSolid {
  const [width, height, depth] = size;
  return {
    frame: AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]),
    leaf: AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.shared(material),
        shape: { type: "box", width, height, depth },
      },
      ports: { origin: originPort() },
      drawing: drawing ?? STORAGE_BOARD_FINISH,
    }),
  };
}
