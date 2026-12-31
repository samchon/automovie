import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieMotionInterval, IAutoMovieStagedCurve } from "@automovie/interface";

import { curveStretch } from "../least-work/curveStretch";
import { BOUND_ROUNDING } from "../staged-motion/BOUND_ROUNDING";
import type { ISwingBorder } from "./ISwingBorder";

/**
 * List the seconds at which a swing passes in the direction of a corner of its border, rising.
 *
 * There the part of the swing across that direction is 0, which is a cubic without a knot inside the piece. One that
 * moves along the direction for the whole piece passes nothing.
 *
 * @param curves Both numbers of the swing.
 * @param piece Seconds without a knot of either curve inside. One of its ends counts for a second beside it within
 *   rounding.
 */
export function cornerSeconds(
  { corners }: Pick<ISwingBorder, "corners">,
  curves: readonly [IAutoMovieStagedCurve, IAutoMovieStagedCurve],
  piece: IAutoMovieMotionInterval,
): readonly number[] {
  const { start, end } = piece;
  const seconds: number = end - start;
  const [first, second]: readonly Float64Array[] = curves.map(
    (curve) => curveStretch(curve, piece)!.coefficients,
  );
  /** Coefficients of a mix of both numbers over the share of the piece. */
  const mix = (a: number, b: number): readonly number[] => {
    let span: number = 1;
    return [0, 1, 2, 3].map((power: number): number => {
      const sum: number = (a * first![power]! + b * second![power]!) * span;
      span *= seconds;
      return sum;
    });
  };
  const shares: Set<number> = new Set();
  for (const { x, y } of corners) {
    const along: readonly number[] = mix(x, y);
    for (const share of AutoMovieGeometryMath.polynomialUnitRoots(mix(-y, x))) {
      const way: number = along[0]! + share * (along[1]! + share * (along[2]! + share * along[3]!));
      if (way > 0)
        shares.add(share <= BOUND_ROUNDING ? 0 : share >= 1 - BOUND_ROUNDING ? 1 : share);
    }
  }
  return [...shares]
    .sort((a, b) => a - b)
    .filter((share, index, all) => index === 0 || share - all[index - 1]! > BOUND_ROUNDING)
    .map((share) => (share === 0 ? start : share === 1 ? end : start + share * seconds));
}
