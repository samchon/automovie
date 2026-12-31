import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { interpolateBernsteinRow } from "../../bernstein-polynomials/interpolateBernsteinRow";
import { clone } from "../../curve/engineCurveMath64/clone";
import { mixCoordinate } from "../../curve/engineCurveMath64/mixCoordinate";

/**
 * Return a leaf's control net, rebuilding it from its subdivision path.
 *
 * The leaf stays unchanged. A caller that reads a compact leaf again keeps the net.
 * Throws for a leaf without its generating restriction.
 */
export function controls(
  leaf: IAutoMovieContourLoftCurves64.ILeaf,
): AutoMovieVector3Tuple[] {
  if (leaf.net !== undefined) return leaf.net;
  if (
    leaf.original === undefined ||
    leaf.path === undefined ||
    !Number.isSafeInteger(leaf.depth) ||
    !Number.isSafeInteger(leaf.path) ||
    leaf.depth < 0 ||
    leaf.depth > 30 ||
    leaf.path < 0 ||
    leaf.path >= 1 << leaf.depth
  )
    throw new Error("Source leaf lacks its generating restriction");
  const path: number = leaf.path;
  const net: AutoMovieVector3Tuple[] = leaf.original.map(
    (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => clone(p),
  );
  for (let level: number = leaf.depth - 1; level >= 0; level--)
    halve(net, ((path >>> level) & 1) === 1);
  return net;
}

/**
 * Restrict an owned net to one of its halves in place.
 *
 * Mixes the same pairs in the same order as a split, so neighbouring leaves share the
 * exact bits of their common end.
 */
function halve(net: AutoMovieVector3Tuple[], second: boolean): void {
  if (second) {
    for (let length: number = net.length; length > 1; --length)
      interpolateBernsteinRow(net, length, 0.5);
    return;
  }
  for (let first: number = 1; first < net.length; ++first)
    for (let i: number = net.length - 1; i >= first; --i) {
      const before: AutoMovieVector3Tuple = net[i - 1]!;
      const own: AutoMovieVector3Tuple = net[i]!;
      own[0] = mixCoordinate(before[0], own[0], 0.5);
      own[1] = mixCoordinate(before[1], own[1], 0.5);
      own[2] = mixCoordinate(before[2], own[2], 0.5);
    }
}
