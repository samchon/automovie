import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * The turn the body ends at: the named position's turn nearest the current
 * one, a half turn going over the named side.
 */
export function toward(
  current: number,
  named: number,
  via: AutoMovieHumanSide,
): number {
  const nearest: number = [-2, -1, 0, 1, 2]
    .map((k: number): number => named + 360 * k)
    .reduce((a: number, b: number): number =>
      Math.abs(b - current) < Math.abs(a - current) - 1e-6 ? b : a,
    );
  if (Math.abs(Math.abs(nearest - current) - 180) > 1e-6) return nearest;
  return via === "left" ? current + 180 : current - 180;
}
