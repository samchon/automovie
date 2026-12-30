import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

type Row = readonly AutoMovieVector3Tuple[];

/**
 * May a fitted section be inserted between two fixed guard sections?
 *
 * Each material column must progress along its original chord. Compare
 * both halves to the old strip at all four corners of each cell, including
 * the wrap. The two adjacent edges at a corner form one triangle of one
 * of the two possible diagonals. A collapsed reference supplies no side.
 */
export function canSplitHumanSection(a: Row, middle: Row, b: Row): boolean {
  for (let i = 0; i < a.length; ++i) {
    const along = V.sub(b[i]!, a[i]!);
    const first = V.sub(middle[i]!, a[i]!);
    const last = V.sub(b[i]!, middle[i]!);
    if (!(V.dot(first, along) > 0 && V.dot(last, along) > 0)) return false;
    for (const j of [(i + a.length - 1) % a.length, (i + 1) % a.length]) {
      const start = V.sub(a[j]!, a[i]!);
      const split = V.sub(middle[j]!, middle[i]!);
      const end = V.sub(b[j]!, b[i]!);
      const before = V.cross(along, start);
      const after = V.cross(along, end);
      if (!(V.dot(before, V.cross(first, start)) > 0 &&
        V.dot(after, V.cross(first, split)) > 0 &&
        V.dot(before, V.cross(last, split)) > 0 &&
        V.dot(after, V.cross(last, end)) > 0)) return false;
    }
  }
  return true;
}
