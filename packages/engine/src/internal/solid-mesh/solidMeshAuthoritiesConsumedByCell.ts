import type { AutoMovieVector2Tuple } from "@automovie/interface";

export function solidMeshAuthoritiesConsumedByCell(
  a: Readonly<AutoMovieVector2Tuple>,
  b: Readonly<AutoMovieVector2Tuple>,
  u: Readonly<AutoMovieVector2Tuple>,
  v: Readonly<AutoMovieVector2Tuple>,
): boolean {
  if (
    a[0] === b[0] &&
    (a[0] === u[0] || a[0] === u[1]) &&
    Math.min(a[1], b[1]) === v[0] &&
    Math.max(a[1], b[1]) === v[1]
  )
    return true;
  if (
    a[1] === b[1] &&
    (a[1] === v[0] || a[1] === v[1]) &&
    Math.min(a[0], b[0]) === u[0] &&
    Math.max(a[0], b[0]) === u[1]
  )
    return true;
  const lowU: number = Math.max(Math.min(a[0], b[0]), u[0]);
  const highU: number = Math.min(Math.max(a[0], b[0]), u[1]);
  const lowV: number = Math.max(Math.min(a[1], b[1]), v[0]);
  const highV: number = Math.min(Math.max(a[1], b[1]), v[1]);
  return (
    lowU === highU &&
    lowV === highV &&
    (lowU === u[0] || lowU === u[1]) &&
    (lowV === v[0] || lowV === v[1])
  );
}
