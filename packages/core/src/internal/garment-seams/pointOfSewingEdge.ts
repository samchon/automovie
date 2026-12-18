import type { IAutoMovieVector2 } from "@automovie/interface";

import type { ISewingEdge } from "./ISewingEdge";

/** The point at a normalized arc length of a stitch line. */
export function pointOfSewingEdge(
  edge: Pick<ISewingEdge, "fractions" | "source">,
  at: number,
): IAutoMovieVector2 {
  const { fractions, source } = edge;
  let j: number = 1;
  while (j < fractions.length - 1 && fractions[j]! < at) ++j;
  const a: IAutoMovieVector2 = source.points[j - 1]!;
  const b: IAutoMovieVector2 = source.points[j]!;
  const t: number = (at - fractions[j - 1]!) / (fractions[j]! - fractions[j - 1]!);
  return t === 1 ? b : { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}
