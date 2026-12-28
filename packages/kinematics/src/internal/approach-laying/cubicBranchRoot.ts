import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * The root on `[0, 2 / c]` of `v² (3 - c v) = r`, in closed form.
 *
 * Substituting `v = (2 / c) w` gives `3 w² - 2 w³ = p` with `p = r c² / 4` in `[0, 1]`.
 * Writing `2 p - 1 = sin(2 a - pi / 2)` with `a = asin(sqrt(p))` yields
 * `w = 2 sin(a / 3) cos(pi / 6 - a / 3)`, avoiding cancellation near `p = 0`.
 */
export function cubicBranchRoot(c: number, r: number): number {
  if (r <= 0) return 0;
  const p: number = Math.min(1, (r * c * c) / 4);
  const third: number = AutoMovieGeometryMath.asin(Math.sqrt(p)) / 3;
  return (
    (4 *
      AutoMovieGeometryMath.sin(third) *
      AutoMovieGeometryMath.cos(Math.PI / 6 - third)) /
    c
  );
}
