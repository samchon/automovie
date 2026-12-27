import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";

/**
 * Share of the breast's projection at a point of the chest: 1 at the foremost
 * point and 0 from the edge of the base on.
 *
 * All margins run out C¹-smoothly into the chest wall without a C⁰ crease:
 * inferior exponent 1.35 holds a full, steep lower pole into the inframammary
 * curve, medial/lateral exponent 1.75 blends smoothly across the side walls,
 * and superior exponent 2.45 keeps the upper pole hollow and borderless below
 * the collar bones.
 *
 * ESTIMATE: exponents (1.35 inferior, 1.75 lateral, 2.45 superior) hold across
 * adult female builds and breast projections.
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
    1.75 + (y < 0 ? -0.4 : 0.7) * focus * focus,
  );
}
