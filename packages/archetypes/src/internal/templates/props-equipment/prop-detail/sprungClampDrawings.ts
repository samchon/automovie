import type { IAutoMovieModelDeclaration, IAutoMovieModelDrawingFinish } from "@automovie/interface";

import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { SPRUNG_CLAMP_DRAWINGS } from "./SPRUNG_CLAMP_DRAWINGS";

/**
 * Two ribbed jaws and their guide, each cut back by the same distance.
 *
 * @param bevel The cut as a share of the thickness of a complete jaw.
 */
export function sprungClampDrawings<D extends string>(bevel: IDetailForm.Length<D>) {
  type Finish = IAutoMovieModelDeclaration.IBind<IAutoMovieModelDrawingFinish, D>;
  const edge = scaled<D>(2, bevel);
  const jaw = (toward: 1 | -1, ribs: IDetailForm.Dress): Finish => ({
    type: "finish",
    bodies: [
      {
        form: { type: "block", unit: "y", edge: quotient<D>(edge, 0.75), cut: true },
        size: { y: 0.75 },
        at: { y: scaled<never>(-0.25, toward) },
      },
      ...ribs.bodies,
    ],
  });
  const back: Finish = {
    type: "finish",
    bodies: [{ form: { type: "block", unit: "z", edge, cut: true } }],
  };
  return [
    { part: "lowerJaw", form: jaw(1, SPRUNG_CLAMP_DRAWINGS.lowerJaw) },
    { part: "upperJaw", form: jaw(-1, SPRUNG_CLAMP_DRAWINGS.upperJaw) },
    { part: "clampBack", form: back },
  ] as const;
}
