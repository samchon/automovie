import { quotient } from "../authored-measures/quotient";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { turnedForm } from "./turnedForm";

/**
 * A wire or cord wound closely round a bar, seen as rings that lie side by side.
 *
 * @param floor The radius between two rings, a share of the bar's.
 */
export function windings(
  count: number,
  floor: number = 0.8,
): IDetailForm.Dress {
  return turnedForm([
    ...Array.from({ length: count }, (_, turn): IDetailForm.Meridian<IDetailForm.Length<never>> => {
      const at = (share: number) => quotient<never>(sum<never>(turn, share), count);
      return [[floor, at(0)], [1, at(0.3)], [1, at(0.7)]];
    }).flat(),
    [floor, 1],
  ]);
}
