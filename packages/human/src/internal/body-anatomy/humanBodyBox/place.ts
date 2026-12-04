import type { IAutoMovieHumanBodyBox } from "@automovie/interface";

import { range } from "./range";

export function place(
  supplied: IAutoMovieHumanBodyBox.IPlaceSupplied,
  girth: number,
  breadth: IAutoMovieHumanBodyBox.PlaceBreadth,
  depth: IAutoMovieHumanBodyBox.PlaceDepth,
): IAutoMovieHumanBodyBox.IPlaceResult {
  const g: number = supplied.girth ?? girth;
  const w: number = supplied.breadth ?? breadth(g);
  const d: number = supplied.depth ?? depth(g);
  if (supplied.girth === undefined) {
    const [rhombus, box] = range(w, d);
    return {
      breadth: w,
      depth: d,
      girth: Math.min(box, Math.max(rhombus, g)),
    };
  }
  if (supplied.breadth === undefined && supplied.depth === undefined) {
    const [rhombus, box] = range(w, d);
    const s: number = Math.min(g / rhombus, Math.max(g / box, 1));
    return { breadth: s * w, depth: s * d, girth: g };
  }
  if (supplied.breadth === undefined)
    return { breadth: within(w, g, d), depth: d, girth: g };
  if (supplied.depth === undefined)
    return { breadth: w, depth: within(d, g, w), girth: g };
  return { breadth: w, depth: d, girth: g };
}

/*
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
