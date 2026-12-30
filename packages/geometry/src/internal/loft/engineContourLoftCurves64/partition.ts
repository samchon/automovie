import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { finiteBinary64Grid } from "../../binary64/finiteBinary64Grid";
import { midpoint } from "../../scalar-arithmetic/scalarArithmetic/midpoint";
import { closest } from "../engineContourSlit64/closest";
import { controls } from "./controls";

/** Default leaf budget per partition call, preventing 2^30 runaway subdivision on degenerate tolerances. */
const MAX_PARTITION_LEAVES: number = 16_384;

/**
 * Subdivide a Bézier leaf until each piece is flat within a chord tolerance.
 *
 * Throws for a nonpositive tolerance, an empty restriction, unresolved path
 * metadata, or exceeding the leaf subdivision budget.
 */
export function partition(
  leaf: IAutoMovieContourLoftCurves64.ILeaf,
  toleranceMm: number,
  maxLeaves: number = MAX_PARTITION_LEAVES,
): IAutoMovieContourLoftCurves64.ILeaf[] {
  if (
    !(toleranceMm > 0 && toleranceMm < Infinity) ||
    leaf.end <= leaf.start ||
    !Number.isSafeInteger(leaf.depth) ||
    leaf.depth < 0 ||
    (leaf.depth > 30 && leaf.original !== undefined) ||
    !Number.isSafeInteger(maxLeaves) ||
    maxLeaves < 1
  )
    throw new Error(
      "An increasing source restriction and positive chord tolerance are required",
    );
  if (
    leaf.original !== undefined &&
    (leaf.path === undefined ||
      !Number.isSafeInteger(leaf.path) ||
      leaf.path < 0 ||
      leaf.path >= 1 << leaf.depth)
  )
    throw new Error("Source half-path metadata is unresolved");
  const result: IAutoMovieContourLoftCurves64.ILeaf[] = [];
  let splits: number = 0;
  function visit(current: IAutoMovieContourLoftCurves64.ILeaf): void {
    const p: AutoMovieVector3Tuple[] = controls(current);
    if (
      withinChord(p[1], p[0], p[3], toleranceMm) &&
      withinChord(p[2], p[0], p[3], toleranceMm) &&
      (AutoMovieGeometrySolidVector.distance(p[0], p[3]) > 0 ||
        p.every((q: AutoMovieVector3Tuple): boolean =>
          q.every((x: number, k: number): boolean => x === p[0][k]),
        ))
    ) {
      result.push(current);
      return;
    }
    if (current.depth >= 30)
      throw new Error("Cubic tessellation reached numeric subdivision limit");
    // A binary subdivision tree with `splits` internal splits produces `1 + splits` leaves.
    if (1 + splits >= maxLeaves)
      throw new Error("Cubic tessellation reached leaf subdivision budget");
    ++splits;
    const mid: number = midpoint(current.start, current.end);
    if (mid <= current.start || mid >= current.end)
      throw new Error("Cubic subdivision phase is unresolved");
    const halves: [
      AutoMovieBernsteinPolynomial64,
      AutoMovieBernsteinPolynomial64,
    ] = AutoMovieGeometryBernsteinSubdivision64.split(p, 0.5);
    visit({
      net: halves[0],
      start: current.start,
      end: mid,
      depth: current.depth + 1,
      ...(current.original === undefined
        ? {}
        : { original: current.original, path: current.path! * 2 }),
    });
    visit({
      net: halves[1],
      start: mid,
      end: current.end,
      depth: current.depth + 1,
      ...(current.original === undefined
        ? {}
        : { original: current.original, path: current.path! * 2 + 1 }),
    });
  }
  visit(leaf);
  return result;
}

/** Decide flatness against the segment itself, including its endpoints. */
function withinChord(
  p: AutoMovieVector3Tuple,
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
  limit: number,
): boolean {
  const distance = closest(p, a, b).distance;
  // Bound the projected displacement, interpolation and final norm.
  // A clamped share can move the foot by at most its error times the span.
  const size = Math.abs(a[0]) + Math.abs(a[1]) + Math.abs(a[2]) +
    Math.abs(b[0]) + Math.abs(b[1]) + Math.abs(b[2]) + distance;
  const error = 64 * (Number.EPSILON * size + Number.MIN_VALUE);
  if (distance + error < limit) return true;
  if (distance - error > limit) return false;
  const grid = finiteBinary64Grid([...a, ...b, ...p, limit]);
  let square = 0n, along = 0n, span = 0n;
  for (let k = 0; k < 3; ++k) {
    const offset = grid[6 + k]! - grid[k]!;
    const edge = grid[3 + k]! - grid[k]!;
    square += offset * offset;
    along += offset * edge;
    span += edge * edge;
  }
  const bound = grid[9]! * grid[9]!;
  if (along <= 0n) return square <= bound;
  if (along >= span) return square - 2n * along + span <= bound;
  return (square - bound) * span <= along * along;
}
