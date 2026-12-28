import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";

/**
 * Share of the breast's projection at a point of the chest: 1 at the foremost
 * point and 0 from the edge of the base on.
 *
 * Only the lower border is a fold. There the exponent is 2 with a strictly monotone fullness factor `(1 + 1.35 * focus² * off)` (derivative
 * `(1 - u)(-0.65 - 4.05 u) < 0` for all `u in [0, 1)`), which holds the volume down into the fold. The other three margins run out of the
 * chest wall. The higher their exponent, the more evenly the slope wanes on the way, and none ends in a circle that the light would show.
 *
 * ESTIMATE for adult women of every size: the exponents are 2.1 to the side, 2.65 to the median and 5 upwards. The last one leaves half the
 * projection at 0.36 of the way to the upper border, so the upper side is straight to slightly hollow, as Mallucci & Branford found it.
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
  const beside: number = x > 0 ? 2.65 : 2.1;
  const power: number = beside + ((y < 0 ? 2 : 5) - beside) * focus2;
  const fullness: number = y < 0 ? 1 + 1.35 * focus2 * off : 1;
  return AutoMovieGeometryMath.pow(1 - off, power) * fullness;
}
