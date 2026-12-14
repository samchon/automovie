import type { IAutoMovieVector3 } from "@automovie/interface";

/** Keep the first point at each XZ coordinate. */
export function dedupeXZ(
  points: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  return points.filter((p: IAutoMovieVector3, at: number): boolean => {
    let first: boolean = true;
    for (let before: number = 0; first && before < at; before++)
      first = points[before]!.x !== p.x || points[before]!.z !== p.z;
    return first;
  });
}
