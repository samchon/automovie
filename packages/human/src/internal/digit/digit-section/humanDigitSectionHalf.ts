import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieHumanSeamKnot } from "@automovie/interface";

import type { IHumanDigitSectionHalf } from "./IHumanDigitSectionHalf";
import { humanDigitSectionDerivative } from "./humanDigitSectionDerivative";

/**
 * A half of depth `h` and half width `w` whose side speed is `lambda` and whose apex curvature is
 * `rho` times the half ellipse's. Refused where the half would not stay
 * convex: `rho` outside (0, 1.5], or a side speed so far from the depth that
 * the profile turns back.
 */
export function humanDigitSectionHalf(
  h: number,
  w: number,
  lambda: number,
  rho: number,
  name: string,
): IHumanDigitSectionHalf {
  const a: number = (1 - rho) / 2;
  const c: number = lambda / h - 1 - a;
  if (h <= 0 || rho <= 0 || rho > 1.5)
    throw new Error(
      `The ${name} half needs a positive depth and an apex share in (0, 1.5], not ${h} and ${rho}`,
    );
  // s' must stay positive on (0, pi/2) for the profile to rise to its apex.
  for (let i: number = 0; i < 64; i++) {
    const t: number = ((i + 0.5) / 64) * (Math.PI / 2);
    if (humanDigitSectionDerivative(t, a, c) <= 0)
      throw new Error(
        `The ${name} half turns back: side speed ${lambda} over depth ${h} with apex share ${rho}`,
      );
  }
  return {
    jet: (theta: number, sign: number): IAutoMovieHumanSeamKnot.Jet => {
      const s: number = Math.sin(theta);
      const k: number = Math.cos(theta);
      const value: number = s + a * s * k * k + c * s * AutoMovieGeometryMath.pow(k, 4);
      const first: number = humanDigitSectionDerivative(theta, a, c);
      const second: number =
        -s +
        a * (-3 * k * k * s - 4 * s * k * k + 2 * AutoMovieGeometryMath.pow(s, 3)) +
        c * (-5 * AutoMovieGeometryMath.pow(k, 4) * s - 8 * s * AutoMovieGeometryMath.pow(k, 4) + 12 * AutoMovieGeometryMath.pow(s, 3) * k * k);
      return [
        [sign * w * k, sign * h * value],
        [-sign * w * s, sign * h * first],
        [-sign * w * k, sign * h * second],
      ];
    },
  };
}
