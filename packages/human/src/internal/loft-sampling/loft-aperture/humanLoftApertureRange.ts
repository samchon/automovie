import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanLoftApertureConstruction,
} from "@automovie/interface";

/** Lowest and highest world height of the margin, mm. */
export function humanLoftApertureRange(
  margin: readonly AutoMovieVector3Tuple[],
): IAutoMovieHumanLoftApertureConstruction.RangeResult {
  let lo: number = Infinity;
  let hi: number = -Infinity;
  for (const p of margin) {
    lo = Math.min(lo, p[1]);
    hi = Math.max(hi, p[1]);
  }
  return [lo, hi];
}
