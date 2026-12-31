import { signedProductUpper } from "./signedProductUpper";

/** Upward-rounded product of two binary64 intervals. */
export function intervalProductUpper(aLo: number, aHi: number, bLo: number, bHi: number): number {
  return Math.max(
    signedProductUpper(aLo, bLo),
    signedProductUpper(aLo, bHi),
    signedProductUpper(aHi, bLo),
    signedProductUpper(aHi, bHi),
  );
}
