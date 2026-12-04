import type { AutoMovieVector2Tuple } from "@automovie/interface";

export function tangent(
  weight: number,
  before: AutoMovieVector2Tuple,
  edge: AutoMovieVector2Tuple,
  after: AutoMovieVector2Tuple,
): AutoMovieVector2Tuple {
  const d1: number =
    Math.hypot(edge[0] - before[0], edge[1] - before[1]) || 1;
  const d2: number = Math.hypot(after[0] - edge[0], after[1] - edge[1]) || 1;

  // Bessel's tangent: (d2 c1 + d1 c2) / (d1 + d2) with c1, c2 the unit chords.
  const bx: number =
    (d2 * (edge[0] - before[0])) / d1 + (d1 * (after[0] - edge[0])) / d2;
  const by: number =
    (d2 * (edge[1] - before[1])) / d1 + (d1 * (after[1] - edge[1])) / d2;

  // Turn by angle, not by a blend of the two vectors: they point nearly
  // opposite where the edge stands under its neighbours, and a blend
  // swings through zero (85 degrees between a fifth and a half of the
  // corner) instead of turning evenly.
  const from: number = Math.PI;
  let delta: number = Math.atan2(by, bx) - from;
  delta = Math.atan2(Math.sin(delta), Math.cos(delta));
  const angle: number = from + weight * delta;

  return [Math.cos(angle), Math.sin(angle)];
}
