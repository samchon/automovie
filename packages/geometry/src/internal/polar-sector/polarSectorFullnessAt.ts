
import { readPolarSectorJet } from "./readPolarSectorJet";
import type { IAutoMoviePolarSector } from "../../geometry/curve/IAutoMoviePolarSector";

/**
 * The fullness that puts a sector's middle at a radius: the inverse of the
 * sector rule at `xi = 1/2`, where its bump is 1.
 */
export function polarSectorFullnessAt(
  a: IAutoMoviePolarSector.IGuide,
  b: IAutoMoviePolarSector.IGuide,
  width: number,
  middle: number,
): number {
  return middle - readPolarSectorJet(a, b, width, 0, 0.5)[0];
}
