import type { IAutoMovieVector2 } from "@automovie/interface";

// Evaluate quadratic and cubic Bernstein polynomials by de Casteljau.
export function cutPoint(
  control: readonly IAutoMovieVector2[],
  t: number,
): IAutoMovieVector2 {
  if (t === 0) return control[0]!;
  if (t === 1) return control[control.length - 1]!;
  const row: IAutoMovieVector2[] = [...control];
  for (let last: number = row.length - 1; last; --last)
    for (let i: number = 0; i < last; ++i)
      row[i] = {
        x: (1 - t) * row[i]!.x + t * row[i + 1]!.x,
        y: (1 - t) * row[i]!.y + t * row[i + 1]!.y,
      };
  return row[0]!;
}
