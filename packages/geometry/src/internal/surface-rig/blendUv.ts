import type { IAutoMovieSurfaceNetwork } from "@automovie/interface";

import { overflowsBinary64 } from "../binary64/overflowsBinary64";

/** Interpolate UV along a direction, recovering finite convex values. */
export function blendUv(
  axis: IAutoMovieSurfaceNetwork.IUvAxisMapping,
  numerator: number,
  denominator: number,
): number {
  if (numerator === 0) return axis.atZero;
  if (numerator === denominator) return axis.atOne;
  const difference: number = axis.atOne - axis.atZero;
  const ordinary: number = axis.atZero + (difference * numerator) / denominator;
  // These infinity tests detect overflow of this code's own interpolation, not
  // an invalid input, and select the reordered forms.
  if (!overflowsBinary64(ordinary)) return ordinary;
  const fraction: number = numerator / denominator;
  const reordered: number = axis.atZero + difference * fraction;
  return !overflowsBinary64(reordered)
    ? reordered
    : axis.atZero * (1 - fraction) + axis.atOne * fraction;
}
