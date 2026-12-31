import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/**
 * Equal pieces side by side across a cell, from -0.5 to 0.5.
 *
 * @param share How much of its own place each piece takes.
 */
export function evenSpans(
  count: number,
  share: number,
): readonly (readonly [from: IDetailForm.Length<never>, to: IDetailForm.Length<never>])[] {
  const half = quotient<never>(scaled<never>(0.5, share), count);
  return Array.from({ length: count }, (_, i) => {
    const middle = difference<never>(quotient<never>(sum<never>(i, 0.5), count), 0.5);
    return [difference<never>(middle, half), sum<never>(middle, half)] as const;
  });
}
