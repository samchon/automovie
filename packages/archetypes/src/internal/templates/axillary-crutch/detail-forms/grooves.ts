import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/**
 * Rows of a meridian for equal grooves round a part, as in a ribbed grip, a knurl or a thread.
 *
 * @param from Where the first one begins, a share of the length.
 * @param to Where the last one ends.
 * @param floor The radius at their floors, a share of the part's.
 * @param crest The radius between them.
 */
export function grooves(
  from: number,
  to: number,
  count: number,
  floor: number,
  crest: number = 1,
): IDetailForm.Meridian<IDetailForm.Length<never>> {
  const pitch = quotient<never>(difference<never>(to, from), count);
  return Array.from({ length: count }, (_, index) => {
    const start = sum<never>(from, scaled<never>(index, pitch));
    const at = (share: number) => sum<never>(start, scaled<never>(share, pitch));
    return [[crest, start], [floor, at(0.25)], [floor, at(0.45)], [crest, at(0.7)]] as const;
  }).flat();
}
