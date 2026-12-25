import type {
  IAutoMovieOrientedPlane,
  IAutoMovieSweepPath,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieSweepTransport } from "../../geometry/sweep/IAutoMovieSweepTransport";

/** Expose an updated, framed transport as a path reader. */
export function pathSweepTransport(
  transport: IAutoMovieSweepTransport,
): IAutoMovieSweepPath {
  const out: Float64Array = new Float64Array(12);
  function vector(at: number): IAutoMovieVector3 {
    return {
      x: out[at]!,
      y: out[at + 1]!,
      z: out[at + 2]!,
    };
  }
  return {
    length: transport.length(),
    point: (u: number): IAutoMovieVector3 => {
      transport.point(u, out, 0);
      return vector(0);
    },
    tangent: (u: number): IAutoMovieVector3 => {
      transport.tangent(u, out, 0);
      return vector(0);
    },
    frame: (u: number): IAutoMovieOrientedPlane => {
      transport.frame(u, out, 0);
      return {
        origin: vector(0),
        x: vector(3),
        y: vector(6),
        normal: vector(9),
      };
    },
  };
}
