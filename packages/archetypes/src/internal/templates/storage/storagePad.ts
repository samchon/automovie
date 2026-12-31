import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import type { IStorageSite } from "./IStorageSite";
import type { StorageDirection } from "./StorageDirection";
import type { StorageMeasure } from "./StorageMeasure";
import type { StoragePoint } from "./StoragePoint";
import { storageFacing } from "./storageFacing";

/** A flat rectangular contact pad in the XZ plane of its outward frame. */
export function storagePad(
  size: readonly [width: StorageMeasure, depth: StorageMeasure],
  at: StoragePoint,
  out: StorageDirection,
): IStorageSite {
  const [width, depth] = size;
  const frame = storageFacing(at, out);
  return {
    frame,
    site: AutoMovieArchetypeContact.pad({ frame, width, depth }),
  };
}
