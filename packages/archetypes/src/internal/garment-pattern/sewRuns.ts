import type { IAutoMovieGarmentSeam } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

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
  const port = (piece: string, edges: readonly string[]): G.IPort => ({
    spans: edges.map((edge) => ({ panel: piece, edge, from: 0, to: 1 })),
    runs: edges.map((run) => ({ piece, run })),
  });
  // Callers list the second edges in correspondence order. A port follows its own chart.
  return G.join({ id, a: port(a, runs), b: port(b, [...others].reverse()) }).seams![0]!;
}
