import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { PROP_DRESSES } from "./PROP_DRESSES";

/** Four rubber ribs on the face that a phone stands against. */
const ribs = (toward: 1 | -1): IDetailForm.Dress =>
  piecedForm(
    ...[-0.33, -0.11, 0.11, 0.33].map((z) => ({
      dress: PROP_DRESSES.timberX,
      size: [0.9, 0.35, 0.12] as const,
      at: [0, scaled<never>(0.325, toward), z] as const,
    })),
  );

/** The facing pads on the two jaws of a sprung phone clamp. */
export const SPRUNG_CLAMP_DRAWINGS = {
  lowerJaw: ribs(1),
  upperJaw: ribs(-1),
} as const;
