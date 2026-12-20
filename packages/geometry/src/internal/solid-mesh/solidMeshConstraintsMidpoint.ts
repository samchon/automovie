import type { AutoMovieVector2Tuple } from "@automovie/interface";

export function solidMeshConstraintsMidpoint(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
): AutoMovieVector2Tuple {
  return [
    a[0] === b[0] ? a[0] : a[0] / 2 + b[0] / 2,
    a[1] === b[1] ? a[1] : a[1] / 2 + b[1] / 2,
  ];
}
