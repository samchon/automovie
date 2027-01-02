import { ImportFault } from "../../fault/ImportFault";

/** A glTF FLOAT has 24 significand bits and a greatest unbiased exponent of 127. */
export function admitAnimationValues(values: readonly number[], path: string): void {
  // (2 - 2^-23) times 2^127, exactly representable as binary64.
  const maximum: number = 3.4028234663852886e38;
  for (let i: number = 0; i < values.length; ++i) {
    if (Math.abs(values[i]!) <= maximum) continue;
    throw new ImportFault(path, `Animation component ${i} is outside the glTF FLOAT range.`);
  }
}
