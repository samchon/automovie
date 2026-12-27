import type { IDetailForm } from "../detail-forms/IDetailForm";
import { bodies } from "../detail-forms/bodies";
import { slab } from "../detail-forms/slab";

/** A domed lamp glass that rises out of its bezel. A design choice. */
export function lens(axis: IDetailForm.Axis): IDetailForm.Dress {
  return bodies(
    slab(axis, [
      [-0.5, 0.22, 0.25],
      [-0.3, 0.12, 0.25],
      [0, 0.08, 0.25],
      [0.3, 0.12, 0.25],
      [0.5, 0.22, 0.25],
    ]),
    slab(axis, [
      [-0.22, 0, 0.3],
      [0.22, 0, 0.3],
    ]),
  );
}
