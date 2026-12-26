import type {
  AutoMovieVector3Tuple,
  IAutoMovieCurveMath64,
} from "@automovie/interface";

import { clone } from "./clone";
import { split } from "./split";

/**
 * Subdivide a cubic by positive relative widths.
 *
 * Widths set fractions and need not sum to one; a nonpositive width is refused.
 */
export function partition(
  a: readonly AutoMovieVector3Tuple[],
  widths: readonly number[],
  affine: boolean = false,
): IAutoMovieCurveMath64.Span[] {
  if (widths.some((w: number): boolean => !Number.isFinite(w) || w <= 0))
    throw new Error("Positive actual phase widths required");
  let remaining: number = widths.reduce(
    (s: number, w: number): number => s + w,
    0,
  );
  let rest: IAutoMovieCurveMath64.Span = a.map(
    clone,
  ) as IAutoMovieCurveMath64.Span;
  const out: IAutoMovieCurveMath64.Span[] = [];
  for (const w of widths.slice(0, -1)) {
    const parts: [IAutoMovieCurveMath64.Span, IAutoMovieCurveMath64.Span] =
      split(rest, w / remaining, affine);
    out.push(parts[0]);
    rest = parts[1];
    remaining -= w;
  }
  return [...out, rest];
}
