import type { IEquineSurcinglePad } from "./IEquineSurcinglePad";

/**
 * The back pad's thickness, length behind the surcingle and width, metres:
 * the 3 cm thickness limit, and 0.6 and 0.5 (estimates inside the 80 cm
 * length and 90 cm width limits).
 */
export const EQUINE_SURCINGLE_PAD: Readonly<IEquineSurcinglePad> = {
  thick: 0.03,
  length: 0.6,
  width: 0.5,
};
