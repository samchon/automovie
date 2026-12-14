import { IPA_VISEMES } from "./IPA_VISEMES";

/*
 * The longest table entry, in code points, so matching can try it first.
 */
export const LONGEST_IPA_PHONEME: number = Math.max(
  ...Object.keys(IPA_VISEMES).map(
    (symbol: string): number => Array.from(symbol).length,
  ),
);
