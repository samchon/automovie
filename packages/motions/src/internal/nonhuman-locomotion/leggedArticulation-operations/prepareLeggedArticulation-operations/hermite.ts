import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ISegment } from "./ISegment";

/** towr's CubicHermitePolynomial::UpdateCoeff for a segment of duration `T`. */
export function hermite(
  p0: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  v1: IAutoMovieVector3,
  T: number,
): ISegment {
  function component(key: "x" | "y" | "z"): [number, number, number, number] {
    return [
      p0[key],
      v0[key],
      -(3 * (p0[key] - p1[key]) + T * (2 * v0[key] + v1[key])) / (T * T),
      (2 * (p0[key] - p1[key]) + T * (v0[key] + v1[key])) / (T * T * T),
    ];
  }
  const [ax, bx, cx, dx] = component("x");
  const [ay, by, cy, dy] = component("y");
  const [az, bz, cz, dz] = component("z");
  return {
    a: { x: ax, y: ay, z: az },
    b: { x: bx, y: by, z: bz },
    c: { x: cx, y: cy, z: cz },
    d: { x: dx, y: dy, z: dz },
  };
}
