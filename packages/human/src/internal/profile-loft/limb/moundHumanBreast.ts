import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";

/**
 * Share of the breast's projection at a point of the chest: 1 at the foremost
 * point and 0 from the edge of the base on.
 *
 * Every margin has exponent >= 2 so boundary curvature stays bounded everywhere
 * with no C⁰ crease or infinite-curvature shelf: lateral/medial exponent 2.1
 * and superior exponent 2.65 are C²-smooth into the chest wall, while the
 * inferior pole pairs exponent 2.0 with a strictly monotone lower-pole fullness
 * factor `(1 + 1.35 * focus² * off)` (derivative `(1 - u)(-0.65 - 4.05 u) < 0`
 * for all `u in [0, 1)`) to hold teardrop volume into the inframammary curve.
 *
 * ESTIMATE: exponents (2.0 inferior, 2.1 lateral, 2.65 superior) and inferior
 * fullness factor (1.35, monotone bound < 2.0) hold across adult female builds
 * and breast projections.
 *
 * @param across Way round the chest from the foremost point towards the median, in the unit of `half`.
 * @param up Way up the chest from the foremost point, in the unit of `fold` and `upper`.
 * @param inner Half width towards the median, where it differs from that to the side.
 * @reference Mallucci & Branford (2012), "Concepts in aesthetic breast dimensions: analysis of the ideal breast", J Plast Reconstr Aesthet Surg 65:8-16.
 */
export function moundHumanBreast(
  { half, fold, upper }: IHumanBreastBase,
  across: number,
  up: number,
  inner: number = half,
): number {
  const [x, y]: [number, number] = [
    across / (across > 0 ? inner : half),
    up / (up < 0 ? fold : upper),
  ];
  const off: number = x * x + y * y;
  if (off >= 1) return 0;
  /** 1 straight up or down, 0 to the sides. */
  const focus: number = off > 0 ? (y * y) / off : 0;
  const focus2: number = focus * focus;
  const power: number = y < 0 ? 2.1 - 0.1 * focus2 : 2.1 + 0.55 * focus2;
  const fullness: number = y < 0 ? 1 + 1.35 * focus2 * off : 1;
  return AutoMovieGeometryMath.pow(1 - off, power) * fullness;
}
