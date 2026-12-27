import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import { PROP_DRESSES } from "./PROP_DRESSES";

/** A moulded jaw with rubber ribs on the face that a phone stands against. */
const jaw = (toward: 1 | -1): IDetailForm.Dress =>
  piecedForm(
    { dress: roundedBox(0.3), size: [1, 0.75, 1], at: [0, -0.125 * toward, 0] },
    ...[-0.33, -0.11, 0.11, 0.33].map((z) => ({
      dress: PROP_DRESSES.timberX,
      size: [0.9, 0.35, 0.12] as const,
      at: [0, 0.325 * toward, z] as const,
    })),
  );

/** The parts of a sprung phone clamp. */
export const SPRUNG_CLAMP_DRAWINGS = [
  { part: "lowerJaw", form: jaw(1) },
  { part: "upperJaw", form: jaw(-1) },
  { part: "clampBack", form: roundedBox(0.3) },
] as const;
