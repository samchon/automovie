import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieVector3Tuple,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { AutoMovieGeometrySolidVector } from "../../../geometry/solid/AutoMovieGeometrySolidVector";
import { powBinary64 } from "../../binary64/binary64Operations";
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
    toleranceMm <= 0 ||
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
      leaf.path < 0 ||
      leaf.path >= powBinary64(2, leaf.depth))
  )
    throw new Error("Source half-path metadata is unresolved");
  const result: IAutoMovieContourLoftCurves64.ILeaf[] = [];
  let splits: number = 0;
  function visit(current: IAutoMovieContourLoftCurves64.ILeaf): void {
    const p: AutoMovieVector3Tuple[] = controls(current);
    if (
      closest(p[1], p[0], p[3]).distance <= toleranceMm &&
      closest(p[2], p[0], p[3]).distance <= toleranceMm &&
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
    const mid: number = (current.start + current.end) / 2;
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
