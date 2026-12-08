import type {
  IAutoMovieHumanDigitSector,
  IAutoMovieHumanSeamKnot,
} from "@automovie/interface";

import { humanSeamAdopt } from "../../seam/seam/humanSeamAdopt";
import { humanSeamQuintic } from "../../seam/seam/humanSeamQuintic";

/**
 * The sector's jet at a phase.
 *
 * @param from The guide at the sector's start.
 * @param to The guide at its end.
 * @param span Phase between the two guides, radians.
 * @param start Absolute phase of the start guide.
 * @returns A function of absolute phase giving `[p, p', p'']` per radian.
 */
export function humanDigitSectorOf(
  from: IAutoMovieHumanDigitSector.IGuide,
  to: IAutoMovieHumanDigitSector.IGuide,
  span: number,
  start: number,
): IAutoMovieHumanDigitSector.OfResult {
  function jetOf(g: IAutoMovieHumanDigitSector.IGuide): number[][] {
    const [p, d1, d2] = humanSeamAdopt(
      { point: g.point, tangent: g.tangent, curvature: g.curvature },
      g.speed,
    );
    return [
      p,
      d1.map((v: number): number => v * span),
      d2.map((v: number): number => v * span * span),
    ];
  }
  const lo: number[][] = jetOf(from);
  const hi: number[][] = jetOf(to);
  function at(u: number): number[] {
    return humanSeamQuintic(lo, hi, 1, u);
  }

  return (t: number): IAutoMovieHumanSeamKnot.Jet => {
    // Derivatives of the degree-five polynomial by central differences in
    // the unit parameter: their error is below 1e-6 of the value at this
    // step. Inside a guide's neighbourhood the one-sided clamp of the
    // quintic holds the end values, so the ends are evaluated one step in.
    const u: number = Math.min(1 - H, Math.max(H, (t - start) / span));
    const p: number[] = at(u);
    const a: number[] = at(u - H);
    const b: number[] = at(u + H);
    const d1: number[] = p.map(
      (_: number, k: number): number => (b[k]! - a[k]!) / (2 * H * span),
    );
    const d2: number[] = p.map(
      (v: number, k: number): number =>
        (a[k]! - 2 * v + b[k]!) / (H * H * span * span),
    );
    return [p, d1, d2];
  };
}

/**
 * Central difference step in the unit parameter.
 */
const H: number = 1e-3;
