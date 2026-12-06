import type { AutoMovieBernsteinPolynomial64, AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64 } from "@automovie/interface";
import { AutoMovieEngineBernsteinSubdivision64 } from "../../../geometry/AutoMovieEngineBernsteinSubdivision64";
import { AutoMovieEngineSolidVector } from "../../../geometry/AutoMovieEngineSolidVector";
import { AutoMovieEngineContourSlit64 } from "../../../geometry/AutoMovieEngineContourSlit64";

import { controls } from "./controls";

/**
 * Subdivide a Bézier leaf until each piece is flat within a chord tolerance.
 *
 * Throws for a nonpositive tolerance, an empty restriction or unresolved path
 * metadata.
 */
export function partition(
  leaf: IAutoMovieContourLoftCurves64.ILeaf,
  toleranceMm: number,
): IAutoMovieContourLoftCurves64.ILeaf[] {
  if (
    toleranceMm <= 0 ||
    leaf.end <= leaf.start ||
    leaf.depth < 0 ||
    (leaf.depth > 30 && leaf.original !== undefined)
  )
    throw new Error(
      "An increasing source restriction and positive chord tolerance are required",
    );
  if (
    leaf.original !== undefined &&
    (leaf.path === undefined || leaf.path < 0 || leaf.path >= 2 ** leaf.depth)
  )
    throw new Error("Source half-path metadata is unresolved");
  const result: IAutoMovieContourLoftCurves64.ILeaf[] = [];
  function visit(current: IAutoMovieContourLoftCurves64.ILeaf): void {
    const p: AutoMovieVector3Tuple[] = controls(current);
    const error: number = Math.max(
      AutoMovieEngineContourSlit64.closest(p[1], p[0], p[3])
        .distance,
      AutoMovieEngineContourSlit64.closest(p[2], p[0], p[3])
        .distance,
    );
    const constant: boolean = p.every((q: AutoMovieVector3Tuple): boolean =>
      q.every((x: number, k: number): boolean => x === p[0][k]),
    );
    if (
      error <= toleranceMm &&
      (AutoMovieEngineSolidVector.distance(p[0], p[3]) > 0 || constant)
    ) {
      result.push(current);
      return;
    }
    if (current.depth >= 30)
      throw new Error("Cubic tessellation reached numeric subdivision limit");
    const mid: number = (current.start + current.end) / 2;
    if (mid <= current.start || mid >= current.end)
      throw new Error("Cubic subdivision phase is unresolved");
    const halves: [
      AutoMovieBernsteinPolynomial64,
      AutoMovieBernsteinPolynomial64,
    ] = AutoMovieEngineBernsteinSubdivision64.split(p, 0.5);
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
