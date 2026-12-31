import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "./IDetailForm";
import { bodies } from "./bodies";
import { slab } from "./slab";

/**
 * A stuffed pad, fullest halfway through its thickness, with a sewn cord round both of its
 * faces. A design choice.
 *
 * @param axis The axis through its thickness.
 */
export function softPad(axis: IDetailForm.Axis): IDetailForm.Dress {
  return bodies(
    slab(axis, [
      [-0.5, 0.18, 0.25],
      [-0.25, 0.05, 0.25],
      [0, 0, 0.25],
      [0.25, 0.05, 0.25],
      [0.5, 0.18, 0.25],
    ]),
    ...[-0.31, 0.25].map((at) => slab(axis, [[at, 0.03, 0.25], [sum<never>(at, 0.06), 0.03, 0.25]])),
  );
}
