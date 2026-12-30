import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanSkinSketch } from "./IHumanSkinSketch";
import { findRowByPlace } from "./shared-topology/findRowByPlace";
import { mixPoint } from "./shared-topology/mixPoint";

/** ESTIMATE: the free shaft starts 45% of the way along the proximal phalanx. */
const DIGIT_EXIT: number = 1.45;

/**
 * Bound the palm blend by the narrowest web at the free shafts. Project the
 * facing walls along each pair's own center line, as the fingers vary in girth
 * and the palm arches. A missing section or coincident centers give no direction
 * in which to measure that pair. A measured overlap leaves no room to round.
 */
export function measureHumanFingerGap(fingers: readonly IHumanSkinSketch[]): number {
  const sections = fingers.map(({ places, rows }) => {
    if (!places || places[0]! > DIGIT_EXIT || places[places.length - 1]! < DIGIT_EXIT) return;
    const at = findRowByPlace(places, DIGIT_EXIT);
    const i = Math.floor(at);
    const row = at === i ? rows[i]! : rows[i]!.map((p, j) => mixPoint(p, rows[i + 1]![j]!, at - i));
    const center: AutoMovieVector3Tuple = V.scale(V.sum(...row), 1 / row.length);
    return { row, center };
  });
  let gap = Infinity;
  for (let i = 1; i < sections.length; ++i) {
    const a = sections[i - 1];
    const b = sections[i];
    if (!a || !b) continue;
    const across = V.unit(V.sub(b.center, a.center));
    if (!across) continue;
    let left = -Infinity;
    let right = Infinity;
    for (const p of a.row) left = Math.max(left, V.dot(p, across));
    for (const p of b.row) right = Math.min(right, V.dot(p, across));
    gap = Math.min(gap, right - left);
  }
  return Math.max(0, gap);
}
