import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { clone } from "../../curve/engineCurveMath64/clone";

/**
 * Return a leaf's control net, rebuilding it from its subdivision path.
 *
 * The rebuilt net is stored on the leaf. Throws for a leaf without its
 * generating restriction.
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
  let net: AutoMovieVector3Tuple[] = leaf.original.map(
    (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple => clone(p),
  );
  for (let level: number = leaf.depth - 1; level >= 0; level--)
    net =
      AutoMovieGeometryBernsteinSubdivision64.split(net, 0.5)[
        (path >>> level) & 1
      ];
  leaf.net = net;
  return net;
}
