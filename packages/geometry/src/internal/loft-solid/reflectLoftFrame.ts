import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { ILoftFrame } from "./ILoftFrame";

/** Reflect a place across the plane x = 0. */
export function reflectLoftFrame(frame: ILoftFrame | null): ILoftFrame {
  const across = ([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
    0 - x,
    y,
    z,
  ];
  const { axes: [p, q, r], origin } = frame ??
    { axes: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], origin: [0, 0, 0] };
  return { axes: [across(p), across(q), across(r)], origin: across(origin) };
}
