import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { piecedForm } from "../detail-forms/piecedForm";
import { roundedBox } from "../detail-forms/roundedBox";
import type { sprungClamp } from "../device-parts/sprungClamp";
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

const LOWER = jaw(1);
const UPPER = jaw(-1);
const BACK = roundedBox(0.3);

/** The parts of a sprung phone clamp, by the sizes that it is declared with. */
export function drawSprungClamp<D extends string>(
  { width, depth, thickness, opening, travel, backWidth }: Omit<
    Parameters<typeof sprungClamp<D>>[0],
    "bevel"
  >,
): AutoMovieArchetypeDetail.ISelection<D>["drawings"] {
  const size = { x: width, y: thickness, z: depth };
  return [
    { part: "lowerJaw", form: LOWER<D>({ size }) },
    { part: "upperJaw", form: UPPER<D>({ size }) },
    {
      part: "clampBack",
      form: BACK<D>({
        size: {
          x: backWidth,
          y: sum(sum(opening, travel), scaled(2, thickness)),
          z: thickness,
        },
      }),
    },
  ];
}
