import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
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
    const along = AutoMovieGeometrySolidVector.sub(b[i]!, a[i]!);
    const first = AutoMovieGeometrySolidVector.sub(middle[i]!, a[i]!);
    const last = AutoMovieGeometrySolidVector.sub(b[i]!, middle[i]!);
    if (!(AutoMovieGeometrySolidVector.dot(first, along) > 0 && AutoMovieGeometrySolidVector.dot(last, along) > 0)) return false;
    for (const j of [(i + a.length - 1) % a.length, (i + 1) % a.length]) {
      const start = AutoMovieGeometrySolidVector.sub(a[j]!, a[i]!);
      const split = AutoMovieGeometrySolidVector.sub(middle[j]!, middle[i]!);
      const end = AutoMovieGeometrySolidVector.sub(b[j]!, b[i]!);
      const before = AutoMovieGeometrySolidVector.cross(along, start);
      const after = AutoMovieGeometrySolidVector.cross(along, end);
      if (!(AutoMovieGeometrySolidVector.dot(before, AutoMovieGeometrySolidVector.cross(first, start)) > 0 &&
        AutoMovieGeometrySolidVector.dot(after, AutoMovieGeometrySolidVector.cross(first, split)) > 0 &&
        AutoMovieGeometrySolidVector.dot(before, AutoMovieGeometrySolidVector.cross(last, split)) > 0 &&
        AutoMovieGeometrySolidVector.dot(after, AutoMovieGeometrySolidVector.cross(last, end)) > 0)) return false;
    }
  }
  return true;
}
