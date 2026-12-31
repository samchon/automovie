import type { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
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
  const port = (edges: readonly (readonly [string, string])[]): AutoMovieArchetypeGarmentPiece.IPort => ({
    runs: edges.map(([piece, run]) => ({ piece, run })),
    spans: edges.map(([panel, edge]) => ({ panel, edge, from: 0, to: 1 })),
  });
  return AutoMovieArchetypeGarmentSeam.join({
    id,
    a: port([a]),
    b: port(side === "right" ? [...b].reverse() : b),
    ease: "spread",
  }).seams![0]!;
}
