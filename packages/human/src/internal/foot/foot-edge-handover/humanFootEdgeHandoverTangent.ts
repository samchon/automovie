import type { AutoMovieVector2Tuple } from "@automovie/interface";

/**
 * An edge's tangent, in the ring's sense: level (`[-1, 0]`) on the floor;
 * round the heel's corner it turns, by the same smoothstep, to the tangent of
 * the parabola through the edge and its two neighbours (Bessel's tangent:
 * each side's chord direction weighted by the other side's length, so the
 * nearer neighbour leads). Held level above the floor, the edge folded every
 * section above the heel's contact, a crease up the back of the heel along
 * the medial edge; the plain chord of the neighbours (Catmull-Rom) pointed
 * the edge at the far border, 75 mm off against the other edge's 22 mm, and
 * the sole's piece turned back on itself.
 *
 * @param weight The prepared share at the edge's height.
 * @param before The neighbour before the edge in the ring's sense.
 * @param edge The edge's own point.
 * @param after The neighbour after it.
 */
export function humanFootEdgeHandoverTangent(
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
