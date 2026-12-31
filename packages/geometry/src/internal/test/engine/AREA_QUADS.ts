import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Four corners in millimetres, counterclockwise from the origin of a chart. */
type Quad = readonly [
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
  AutoMovieVector3Tuple,
];

/**
 * Two quads for which a rounded area gives the wrong answer in published metres.
 *
 * The corners of `collinear` are powers of two times one point, so scaling keeps them on
 * one line. The rounded area of each of its triangles is still not zero. Each triangle of
 * `minute` has an area of 5e-347 square metres, which rounds to zero.
 */
export const AREA_QUADS: { readonly collinear: Quad; readonly minute: Quad } = {
  collinear: [
    [1.1, 1.3, 0],
    [-4 * 1.1, -4 * 1.3, 0],
    [-8 * 1.1, -8 * 1.3, 0],
    [2 * 1.1, 2 * 1.3, 0],
  ],
  minute: [
    [0, 0, 0],
    [1e-170, 0, 0],
    [1e-170, 1e-170, 0],
    [0, 1e-170, 0],
  ],
};
