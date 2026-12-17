import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { skirtTop } from "./skirtTop";

/**
 * The construction points of one quarter of a skirt, by `FittedSkirtPanel` in
 * `assets/garment_programs/skirt_paneled.py` of maria-korosteleva/GarmentCode
 * `d449629979` (MIT, Maria Korosteleva), whose lines the steps name.
 *
 * Both curves of the side stand upright at the hip. The source turns the control
 * point about the hip from a first guess on the chord, so the guess fixes how far
 * from the hip it lies.
 *
 * @param sign The side of the chart the quarter lies on.
 */
export function skirtPoints(
  draft: Skirt.IDraft,
  quarter: Skirt.IQuarter,
  face: "front" | "back",
  side: "left" | "right",
  sign: 1 | -1,
): readonly IAutoMovieGarmentDeclaration.Construction[] {
  const { length, hipDrop, flare, lowAngle } = draft;
  const { hip } = quarter;
  // 120, the body's girth shared among the four quarters.
  const girth: number =
    draft.frontLeft.hip + draft.frontRight.hip + draft.backLeft.hip + draft.backRight.hip;
  const low: number = hip + (girth * (flare - 1)) / 4;
  // 136, the left side lower by what the right side is higher.
  const tilt: number = Math.tan((lowAngle * Math.PI) / 180) * low;
  const { rise, run } = skirtTop(draft, quarter, face);
  const x: number = sign * hip;
  const handle = (
    id: string,
    degrees: number,
    to: string,
    times: number,
  ): IAutoMovieGarmentDeclaration.Construction => ({
    type: "shift",
    id: `${side}.${id}`,
    from: `${side}.seat`,
    degrees,
    length: {
      at: 0,
      of: [{ measure: "distance", from: `${side}.seat`, to: `${side}.${to}`, times }],
    },
  });
  return [
    // 142 and 174, the hem's width of 120 and its tilt of 136.
    { type: "point", id: `${side}.hem`, x: sign * low, y: tilt * -sign - length },
    // 148 and 155.
    { type: "point", id: `${side}.seat`, x, y: -hipDrop },
    { type: "point", id: `${side}.waist`, x: sign * (hip - run), y: rise },
    // 149-151, three quarters along the chord from the hem.
    handle("below", -90, "hem", 1 / 4),
    // 156-157, half along the chord.
    handle("above", 90, "waist", 1 / 2),
  ];
}
