import { AutoMovieGeometryBinary64Operations } from "@automovie/geometry";

import { GAUSS_LEGENDRE_10 } from "../motion-path/geometry/GAUSS_LEGENDRE_10";
import { sumCubic } from "./sumCubic";

/**
 * How far a walk leads whose angle follows from a bend, by ten Gauss-Legendre nodes.
 *
 * @param angle Angle at 0 metres, from `+Z` toward `+X`, radians.
 * @param bending Cubic of the bend over the metres. It turns by at most half a radian in between.
 *
 * @reference [M. Abramowitz and I. A. Stegun, Handbook of Mathematical Functions (NBS, 1964), §25.4.29]: 10-point Gauss-Legendre quadrature integrating unit heading along arc length.
 */
export function sumHeading(
  angle: number,
  bending: Float64Array,
  near: number,
  far: number,
): readonly [x: number, z: number] {
  const trig: Float64Array = new Float64Array(2);
  const half: number = (far - near) / 2;
  const middle: number = (near + far) / 2;
  let [x, z]: [number, number] = [0, 0];
  for (const [node, weight] of GAUSS_LEGENDRE_10) {
    AutoMovieGeometryBinary64Operations.writeSineCosine(
      angle + sumCubic(bending, middle + half * node),
      trig,
      0,
    );
    x += half * weight * trig[0]!;
    z += half * weight * trig[1]!;
  }
  return [x, z];
}
