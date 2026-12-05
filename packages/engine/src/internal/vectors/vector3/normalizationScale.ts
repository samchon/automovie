import { extremeScale } from "./extremeScale";
import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Return the largest absolute component when the vector needs a scaled norm, or
 * zero.
 *
 * The range is that of {@link extremeScale}.
 */
export function normalizationScale(a: IAutoMovieVector3): number {
  const largest: number = Math.max(
    Math.abs(a.x),
    Math.abs(a.y),
    Math.abs(a.z),
  );
  return extremeScale(largest);
}
