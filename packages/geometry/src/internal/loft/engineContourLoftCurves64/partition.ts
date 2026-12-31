import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { midpoint } from "../../scalar-arithmetic/scalarArithmetic/midpoint";
import { controls } from "./controls";
import { halveLeaf } from "./halveLeaf";
import { keepsChord } from "./keepsChord";
import { samePlace } from "./samePlace";

/** Default leaf budget per partition call, preventing 2^30 runaway subdivision on degenerate tolerances. */
const MAX_PARTITION_LEAVES: number = 16_384;

/**
 * Subdivide a Bézier leaf until each piece is flat within a chord tolerance.
 *
 * Measures the curve and not its control net, which can stand a third farther off.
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
    toleranceMm === Infinity ||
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
    // A chord without length would drop a loop that still moves.
    if (
      keepsChord(p, toleranceMm) &&
      (!samePlace(p[0], p[3]) ||
        p.every((q: AutoMovieVector3Tuple): boolean => samePlace(p[0], q)))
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
    for (const half of halveLeaf(current, mid)) visit(half);
  }
  // Every later leaf carries its net, so only a compact source is rebuilt, and once.
  visit(leaf.net === undefined ? { ...leaf, net: controls(leaf) } : leaf);
  return result;
}
