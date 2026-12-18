import type { IAutoMovieGarmentSeam } from "@automovie/interface";

/**
 * Sew one run to the runs of other pieces on the same side of the body, and
 * spread whatever length either has more.
 *
 * @param side The side that is sewn. A left piece is the image of the right one,
 *   so the seam is walked the other way there.
 * @param a The piece and its run.
 * @param b The other pieces and their runs, in the order `a` meets them on the
 *   right.
 */
export function sewMirrored(
  id: string,
  side: "left" | "right",
  a: readonly [piece: string, run: string],
  b: readonly (readonly [piece: string, run: string])[],
): IAutoMovieGarmentSeam {
  const met = side === "right" ? b : [...b].reverse();
  return {
    id,
    a: [{ panel: a[0], edge: a[1], from: 0, to: 1 }],
    b: met.map(([panel, edge]) => ({ panel, edge, from: 1, to: 0 })),
    ease: "spread",
  };
}
