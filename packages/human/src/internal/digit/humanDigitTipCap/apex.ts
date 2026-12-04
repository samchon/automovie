import type { AutoMovieVector3Tuple } from "@automovie/interface";

export function apex(
  at: Readonly<AutoMovieVector3Tuple>,
  tangent: Readonly<AutoMovieVector3Tuple>,
  cap: number,
  length: number,
): AutoMovieVector3Tuple {
  const d: number = length - cap;
  return [
    at[0] + d * tangent[0],
    at[1] + d * tangent[1],
    at[2] + d * tangent[2],
  ];
}
