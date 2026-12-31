import { signedProductLower } from "./signedProductLower";

/** Downward-rounded product of two binary64 intervals. */
export function intervalProductLower(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.min(
    signedProductLower(aLo, bLo),
    signedProductLower(aLo, bHi),
    signedProductLower(aHi, bLo),
    signedProductLower(aHi, bHi),
  );
}
