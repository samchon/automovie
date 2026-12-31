import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";

/**
 * Equal layers one on another along local Y, the first and the last flush with the ends,
 * such as the plates of a weight stack.
 *
 * @param gap The way between two layers, a share of a layer's height.
 */
export function layeredForm(
  count: IDetailForm.Length<never>,
  dress: IDetailForm.Dress,
  gap: number = 0.08,
): IDetailForm.Dress {
  const height = quotient<never>(
    1, sum<never>(count, scaled<never>(gap, difference<never>(count, 1))),
  );
  return {
    type: "finish",
    bodies: [
      {
        form: dress,
        size: { y: height },
        at: { y: difference<never>(height, 1) },
        repeat: { type: "row", count, step: { y: scaled<never>(scaled<never>(2, height), sum<never>(1, gap)) } },
      },
    ],
  };
}
