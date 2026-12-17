import type { IAutoMovieGarmentSeam } from "@automovie/interface";

/**
 * Sew whole runs of two pieces that lie side by side with their outer faces the
 * same way up, so the second walks the seam backward.
 *
 * @param a The piece that walks the runs in the given order.
 * @param b The piece that walks them in the opposite order.
 * @param runs The runs of `a` along the seam.
 * @param others The runs of `b` along the seam, when they are named otherwise.
 */
export function sewRuns(
  id: string,
  a: string,
  b: string,
  runs: readonly string[],
  others: readonly string[] = runs,
): IAutoMovieGarmentSeam {
  return {
    id,
    a: runs.map((edge) => ({ panel: a, edge, from: 0, to: 1 })),
    b: others.map((edge) => ({ panel: b, edge, from: 1, to: 0 })),
  };
}
