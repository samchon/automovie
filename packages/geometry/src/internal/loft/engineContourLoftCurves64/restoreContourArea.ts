import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { midpoint } from "../../scalar-arithmetic/scalarArithmetic/midpoint";
import { controls } from "./controls";
import { halveLeaf } from "./halveLeaf";
import { hasArea } from "./hasArea";
import { partition } from "./partition";

/**
 * Split leaves in place until starts on one line span a plane.
 *
 * Returns false if every control lies on that line, so no split can leave it. A leaf
 * passed once stays on the line, so the search only moves forward.
 *
 * Throws at the leaf budget, at depth thirty and at an interval without a middle.
 *
 * @param leaves Moving leaves of a closed contour whose starts lie on one line,
 *   or one constant leaf if the entire contour stays in one place.
 */
export function restoreContourArea(
  leaves: IAutoMovieContourLoftCurves64.ILeaf[],
  toleranceMm: number,
  maxLeaves: number,
): boolean {
  if (leaves.length === 1) return false;
  // Partition splits every moving leaf with coincident ends. After removal of
  // constant leaves the first chord therefore determines the line.
  const first: AutoMovieVector3Tuple[] = controls(leaves[0]!);
  const origin: AutoMovieVector3Tuple = first[0]!;
  const endpoint: AutoMovieVector3Tuple = first[3]!;
  for (let at: number = 0; at < leaves.length; ) {
    const leaf: IAutoMovieContourLoftCurves64.ILeaf = leaves[at]!;
    if (!controls(leaf).some(leavesLine)) {
      ++at;
      continue;
    }
    const pieces: IAutoMovieContourLoftCurves64.ILeaf[] = split(leaf);
    leaves.splice(at, 1, ...pieces);
    for (let i: number = 1; i < pieces.length; ++i)
      if (leavesLine(controls(pieces[i]!)[0]!)) return true;
  }
  return false;

  /** Whether a point is off the original line of starts. */
  function leavesLine(point: AutoMovieVector3Tuple): boolean {
    return hasArea([origin, endpoint, point]);
  }

  function split(
    leaf: IAutoMovieContourLoftCurves64.ILeaf,
  ): IAutoMovieContourLoftCurves64.ILeaf[] {
    const middle: number = midpoint(leaf.start, leaf.end);
    if (leaf.depth >= 30)
      throw new Error(
        "Closed boundary representation reached numeric subdivision limit",
      );
    if (middle <= leaf.start || middle >= leaf.end)
      throw new Error(
        "Closed boundary representation subdivision phase is unresolved",
      );
    // The split leaf gives up its own place to its two halves.
    const room: number = maxLeaves - (leaves.length - 1);
    if (room < 2)
      throw new Error(
        "Closed boundary representation reached leaf subdivision budget",
      );
    const [before, after]: [
      IAutoMovieContourLoftCurves64.ILeaf,
      IAutoMovieContourLoftCurves64.ILeaf,
    ] = halveLeaf(leaf, middle);
    const first: IAutoMovieContourLoftCurves64.ILeaf[] = partition(
      before,
      toleranceMm,
      room - 1,
    );
    return [...first, ...partition(after, toleranceMm, room - first.length)];
  }
}
