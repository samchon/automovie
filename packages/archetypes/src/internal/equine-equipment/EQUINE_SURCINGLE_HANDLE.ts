import type { IEquineSurcingleHandle } from "./IEquineSurcingleHandle";

/**
 * The handles' grip above the pad's top, metres, and the length of the
 * gripped bar: estimates inside the 280 mm between a handle's fixing points.
 */
export const EQUINE_SURCINGLE_HANDLE: Readonly<IEquineSurcingleHandle> = {
  rise: 0.12,
  length: 0.12,
};
