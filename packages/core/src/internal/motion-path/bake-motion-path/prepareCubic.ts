import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieCoreVector3 } from "../../../math/algebra/AutoMovieCoreVector3";
import { GAUSS_LEGENDRE_8_NODES } from "../../numeric-integration/GAUSS_LEGENDRE_8_NODES";
import { GAUSS_LEGENDRE_8_WEIGHTS } from "../../numeric-integration/GAUSS_LEGENDRE_8_WEIGHTS";
import type { IPathCubic as ICatmullRomSegmentPathCubic } from "../catmull-rom-segment/IPathCubic";
import type { IPreparedAxis } from "./IPreparedAxis";
import type { IPreparedCubic as IBakeMotionPathPreparedCubic } from "./IPreparedCubic";
import { prepareAxis } from "./prepareAxis";

/**
 * The readers of a cubic: its value, its first and second derivative, its unit
 * tangent, its speed and the arc length between two places.
 */
export function prepareCubic(
  cubic: ICatmullRomSegmentPathCubic,
): IBakeMotionPathPreparedCubic {
  const x: IPreparedAxis = prepareAxis(cubic.x);
  const y: IPreparedAxis = prepareAxis(cubic.y);
  const z: IPreparedAxis = prepareAxis(cubic.z);
  const first = (u: number): IAutoMovieVector3 => ({
    x: x.first(u),
    y: y.first(u),
    z: z.first(u),
  });
  const speed = (u: number): number =>
    Math.hypot(x.first(u), y.first(u), z.first(u));
  return {
    point: (u: number): IAutoMovieVector3 => ({
      x: x.value(u),
      y: y.value(u),
      z: z.value(u),
    }),
    first,
    second: (u: number): IAutoMovieVector3 => ({
      x: x.second(u),
      y: y.second(u),
      z: z.second(u),
    }),
    tangent: (u: number): IAutoMovieVector3 =>
      AutoMovieCoreVector3.normalize(first(u)),
    speed,
    length: (a: number, b: number): number => {
      const half: number = (b - a) / 2;
      const middle: number = (a + b) / 2;
      let sum: number = 0;
      for (let k: number = 0; k < GAUSS_LEGENDRE_8_NODES.length; ++k)
        sum +=
          GAUSS_LEGENDRE_8_WEIGHTS[k]! *
          speed(middle + half * GAUSS_LEGENDRE_8_NODES[k]!);
      return sum * half;
    },
    straight:
      cubic.x[2] === 0 &&
      cubic.x[3] === 0 &&
      cubic.y[2] === 0 &&
      cubic.y[3] === 0 &&
      cubic.z[2] === 0 &&
      cubic.z[3] === 0,
  };
}
