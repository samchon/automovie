import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "../detail-forms/IDetailForm";
import { BLADE_CORNERS } from "./BLADE_CORNERS";

/**
 * A ground head along local Y with four edges and hollow faces.
 *
 * @param hollow The middle of a face as `bladeSection` takes it.
 * @param stations Shares of the length from the lower end, of the thickness along X and of the
 *   width along Z.
 */
export function bladeForm(
  hollow: number,
  stations: readonly (readonly [at: number, thick: number, wide: number])[],
): IDetailForm.Dress {
  const points = BLADE_CORNERS.map(([z, x]) => {
    const share: number = z !== 0 && x !== 0 ? hollow : 1;
    return [scaled<never>(z, share), scaled<never>(x, share)] as const;
  });
  return {
    type: "finish",
    bodies: [
      {
        form: {
          type: "drawn",
          axis: "y",
          smooth: true,
          stations: stations.map(([at, thick, wide]) => ({
            at,
            scale: [wide, thick],
            section: { type: "polygon", points },
          })),
        },
      },
    ],
  };
}
