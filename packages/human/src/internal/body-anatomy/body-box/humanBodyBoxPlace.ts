import type { IAutoMovieHumanBodyBox } from "@automovie/interface";

import { humanBodyBoxRange } from "./humanBodyBoxRange";

/**
 * A level's three measures with every default placed inside the range the
 * supplied ones leave, so a defaulted measure is never the cause of a
 * contradiction.
 *
 * The girth is the person's or its own default; each omitted breadth or
 * depth is its survey line on that girth. Then, keeping every supplied value:
 *
 * - a defaulted girth is held inside the box of the breadth and depth;
 * - with the girth supplied and both breadth and depth defaulted, both are
 *   scaled by one factor, keeping their survey proportion, until the girth
 *   lies in their box;
 * - with the girth and one of the two supplied, the other is held inside the
 *   interval that puts the girth in the box: for a supplied breadth W, the
 *   depth from `G / 2 - W` (the box's perimeter reaches G) to
 *   `sqrt(G^2 / 4 - W^2)` (the rhombus's does), an interval that is empty
 *   only when `W > G / 2`, which no depth can mend;
 * - with all three supplied, nothing moves, and {@link diagnose} reports a
 *   contradiction.
 *
 * @param supplied The person's own values, each undefined when omitted, mm.
 * @param girth The girth's default when omitted, mm.
 * @param breadth The breadth's survey line on the girth, mm.
 * @param depth The depth's survey line on the girth, mm.
 * @returns The level's breadth, depth and girth, mm.
 */
export function humanBodyBoxPlace(
  supplied: IAutoMovieHumanBodyBox.IPlaceSupplied,
  girth: number,
  breadth: IAutoMovieHumanBodyBox.PlaceBreadth,
  depth: IAutoMovieHumanBodyBox.PlaceDepth,
): IAutoMovieHumanBodyBox.IPlaceResult {
  const g: number = supplied.girth ?? girth;
  const w: number = supplied.breadth ?? breadth(g);
  const d: number = supplied.depth ?? depth(g);
  if (supplied.girth === undefined) {
    const [rhombus, box] = humanBodyBoxRange(w, d);
    return {
      breadth: w,
      depth: d,
      girth: Math.min(box, Math.max(rhombus, g)),
    };
  }
  if (supplied.breadth === undefined && supplied.depth === undefined) {
    const [rhombus, box] = humanBodyBoxRange(w, d);
    const s: number = Math.min(g / rhombus, Math.max(g / box, 1));
    return { breadth: s * w, depth: s * d, girth: g };
  }
  if (supplied.breadth === undefined)
    return { breadth: within(w, g, d), depth: d, girth: g };
  if (supplied.depth === undefined)
    return { breadth: w, depth: within(d, g, w), girth: g };
  return { breadth: w, depth: d, girth: g };
}

/**
 * A default side of a box held so that a girth lies in the box with the
 * other, supplied side; unchanged when no side can (the supplied side is
 * more than half the girth).
 * Parameter value: The default side, mm.
 * Parameter girth: The girth, mm.
 * Parameter other: The supplied side, mm.
 */
function within(value: number, girth: number, other: number): number {
  const half: number = girth / 2;
  if (other > half) return value;
  return Math.min(
    Math.sqrt(half * half - other * other),
    Math.max(half - other, value),
  );
}
