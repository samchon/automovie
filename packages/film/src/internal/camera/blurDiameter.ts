import type { IAutoMovieFilmView } from "@automovie/interface";

/**
 * Compute the physical circle of confusion in sensor millimetres.
 *
 * @reference [Filament](https://github.com/google/filament): the circle of confusion
 */
export function blurDiameter(view: Pick<IAutoMovieFilmView, "focus" | "lens" | "pupilDiameter">,
  depth: number): number | null {
  const f: number = view.lens.focalLength;
  const focus: number = view.focus * 1000;
  if (focus <= f || depth <= 0) return null;
  const diameter: number = view.pupilDiameter * f / (focus -
    f) *
    Math.abs(1 - view.focus / depth);
  // Own-arithmetic overflow check when (focus - f) or depth is near subnormal.
  return Math.abs(diameter) === Infinity ? null : diameter;
}
