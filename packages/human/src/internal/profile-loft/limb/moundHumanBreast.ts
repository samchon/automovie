import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanBreastBase } from "./IHumanBreastBase";

/**
 * Share of the breast's projection at a point of the chest: 1 at the foremost
 * point and 0 from the edge of the base on.
 *
 * Only the lower border is a fold (exponent 2). The other three margins run out of the
 * chest wall with higher exponents so none ends in a sharp circle. At the center, all
 * quadrants share the same horizontal and vertical second derivatives (`-2 cX` and `-2 cY`),
 * giving a C2-smooth apex while keeping the lower pole fuller and the upper pole hollow.
 *
 * ESTIMATE for adult women of every size: the exponents are 2.4 to the side, 2.75 to the
 * median and 3.0 upwards, with lower curvature ceiling `0.85 / fold^2`.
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
  if (off === 0) return 1;
  /** 1 straight up or down, 0 to the sides. */
  const focus: number = (y * y) / off;
  const focus2: number = focus * focus;
  const beside: number = x > 0 ? 2.75 : 2.4;
  const power: number = beside + ((y < 0 ? 2 : 3) - beside) * focus2;
  const cX: number = Math.min(4.8 / (half * half), 2.75 / (inner * inner));
  const cY: number = Math.min(0.85 / (fold * fold), 3 / (upper * upper));
  const k: number = power - (cX * across * across + cY * up * up) / off;
  const fade: number = k < 0 ? 1 - off : y < 0 ? 1 - 0.5 * off * (1 - focus2) : 1 - 0.5 * off;
  const fullness: number = 1 + k * off * fade;
  return AutoMovieGeometryMath.pow(1 - off, power) * fullness;
}
