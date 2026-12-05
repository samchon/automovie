import type { AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64 } from "@automovie/interface";
import { AutoMovieEngineBernsteinSubdivision64 } from "../../../geometry/AutoMovieEngineBernsteinSubdivision64";
import { AutoMovieEngineCurveMath64 } from "../../../geometry/AutoMovieEngineCurveMath64";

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
    leaf.path < 0 ||
    leaf.path >= 2 ** leaf.depth ||
    leaf.depth < 0 ||
    leaf.depth > 30
  )
    throw new Error("Source leaf lacks its generating restriction");
  const path: number = leaf.path;
  let net: AutoMovieVector3Tuple[] = leaf.original.map(
    (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
      AutoMovieEngineCurveMath64.clone(p),
  );
  for (let level: number = leaf.depth - 1; level >= 0; level--)
    net = AutoMovieEngineBernsteinSubdivision64.split(net, 0.5)[Math.floor(path / 2 ** level) % 2];
  leaf.net = net;
  return net;
}
