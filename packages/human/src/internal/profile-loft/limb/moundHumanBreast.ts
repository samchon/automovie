import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";

/**
 * Share of the breast's projection at a point of the chest: 1 at the foremost
 * point and 0 from the edge of the base on.
 *
 * The medial and lateral margins run out C¹-smoothly (exponent 1.45)
 * into the chest wall with full anatomical volume, while the inferior
 * inframammary fold (`y < 0` near `x = 0`) narrows cleanly to an anatomical
 * crease. Upwards the breast has no border: its upper pole is straight or slightly hollow
 * and runs out into the chest below the collar bones.
 *
 * ESTIMATE: the exponent 2.5 upwards, whose steepest part lies at half of the way.
 *
 * @param across Way round the chest from the foremost point, in the unit of `half`.
 * @param up Way up the chest from the foremost point, in the unit of `fold` and `upper`.
 * @reference Mallucci & Branford (2012), "Concepts in aesthetic breast dimensions: analysis of the ideal breast", J Plast Reconstr Aesthet Surg 65:8-16.
 */
export function moundHumanBreast(
  { half, fold, upper }: IHumanBreastBase,
  across: number,
  up: number,
): number {
  const [x, y]: [number, number] = [
    across / half,
    up / (up < 0 ? fold : upper),
  ];
  const off: number = x * x + y * y;
  if (off >= 1) return 0;
  /** 1 straight up or down, 0 to the sides. */
  const focus: number = off > 0 ? (y * y) / off : 0;
  return AutoMovieGeometryMath.pow(
    1 - off,
    1.45 + (y < 0 ? -0.45 : 1.05) * focus * focus,
  );
}
