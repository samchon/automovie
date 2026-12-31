import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** Multiply before dividing when a third of the signed width loses digits. */
export function shortHermiteHandle(
  point: Readonly<AutoMovieVector3Tuple>,
  rate: Readonly<AutoMovieVector3Tuple>,
  width: number,
): AutoMovieVector3Tuple {
  return [
    point[0] + (width * rate[0]) / 3,
    point[1] + (width * rate[1]) / 3,
    point[2] + (width * rate[2]) / 3,
  ];
}
