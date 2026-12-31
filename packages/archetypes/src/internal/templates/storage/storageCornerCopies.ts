import type { StorageMeasure } from "./StorageMeasure";
import type { StoragePoint } from "./StoragePoint";
import { storageTimes } from "./storageTimes";

/** Four equal corner positions symmetric about X and Z at height `y`. */
export function storageCornerCopies(
  x: StorageMeasure,
  z: StorageMeasure,
  y: StorageMeasure,
): Readonly<Record<string, StoragePoint>> {
  return {
    frontLeft: [x, y, z],
    frontRight: [storageTimes(-1, x), y, z],
    rearLeft: [x, y, storageTimes(-1, z)],
    rearRight: [storageTimes(-1, x), y, storageTimes(-1, z)],
  };
}
