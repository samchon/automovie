import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector2Tuple } from "@automovie/interface";

import type { IHumanLidChord } from "./IHumanLidChord";

/**
 * Way to a place outside an opening from the closest place of its margin.
 *
 * The margin is a closed convex line. Between a chord that faces the place and the closest one no chord lies farther than the
 * first, because all of them lie in the triangle of these two and the place. So the walk goes down to the closest one and ends where
 * both neighbours lie farther. On the side that faces away the distance has a low of its own.
 *
 * @param chords The margin once round, in order.
 * @param start Number of a chord that faces the place, or one beside it.
 */
export function nearHumanLidMargin(
  chords: readonly IHumanLidChord[],
  start: number,
  left: number,
  up: number,
): AutoMovieVector2Tuple {
  const from = (index: number): readonly [squared: number, x: number, y: number] => {
    const chord: IHumanLidChord = chords[index]!;
    const a: number = left - chord.x;
    const b: number = up - chord.y;
    const t: number = AutoMovieGeometryMath.clampUnitInterval((a * chord.dx + b * chord.dy) / chord.squared);
    const x: number = a - t * chord.dx;
    const y: number = b - t * chord.dy;
    return [x * x + y * y, x, y];
  };
  let best: ReturnType<typeof from> = from(start);
  for (const step of [1, chords.length - 1]) {
    let moved: boolean = false;
    for (let at: number = (start + step) % chords.length; at !== start; at = (at + step) % chords.length) {
      const next: ReturnType<typeof from> = from(at);
      if (next[0] >= best[0]) break;
      best = next;
      moved = true;
    }
    if (moved) break;
  }
  return [best[1], best[2]];
}
