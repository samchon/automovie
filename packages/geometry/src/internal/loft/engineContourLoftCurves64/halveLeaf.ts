import type {
  AutoMovieBernsteinPolynomial64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { controls } from "./controls";

/** Split a leaf into its two halves, which share the bits of their common end. */
export function halveLeaf(
  leaf: IAutoMovieContourLoftCurves64.ILeaf,
  middle: number,
): [
  IAutoMovieContourLoftCurves64.ILeaf,
  IAutoMovieContourLoftCurves64.ILeaf,
] {
  const halves: [
    AutoMovieBernsteinPolynomial64,
    AutoMovieBernsteinPolynomial64,
  ] = AutoMovieGeometryBernsteinSubdivision64.split(controls(leaf), 0.5);
  return [half(0, leaf.start, middle), half(1, middle, leaf.end)];

  function half(
    side: 0 | 1,
    start: number,
    end: number,
  ): IAutoMovieContourLoftCurves64.ILeaf {
    return {
      net: halves[side],
      start,
      end,
      depth: leaf.depth + 1,
      ...(leaf.original === undefined
        ? {}
        : { original: leaf.original, path: leaf.path! * 2 + side }),
    };
  }
}
