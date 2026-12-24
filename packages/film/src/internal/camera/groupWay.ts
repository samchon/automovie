import type { IAutoMovieFilmView } from "@automovie/interface";

/**
 * Metres that a camera placed by `fitGroup` at one rotation travels at most over
 * a span, while no framed point travels more than `way`.
 *
 * Each picture edge is a plane through one limiting point, so its offset changes
 * by at most the point's way times the length of the plane's normal. The depth is
 * the difference of two offsets over the difference of their slopes. The two
 * other coordinates are the means of two planes at this depth.
 */
export function groupWay(
  projection: Pick<IAutoMovieFilmView.IProjection, "left" | "right" | "bottom" | "top" | "near">,
  way: number,
): number {
  const [left, right, bottom, top]: readonly number[] =
    [projection.left, projection.right, projection.bottom, projection.top].map(
      (edge: number): number => edge / projection.near,
    );
  const across: number = Math.hypot(1, left!) + Math.hypot(1, right!);
  const upward: number = Math.hypot(1, bottom!) + Math.hypot(1, top!);
  const depth: number = way *
    Math.max(across / (right! - left!), upward / (top! - bottom!));
  return Math.hypot(
    (way * across + (Math.abs(left!) + Math.abs(right!)) * depth) / 2,
    (way * upward + (Math.abs(bottom!) + Math.abs(top!)) * depth) / 2,
    depth,
  );
}
