import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";

/** Add a double-pointed dart inside a piece. */
export function declareInnerDart({
  piece,
  ...innerDart
}: AutoMovieArchetypeGarmentPiece.IInnerDart): AutoMovieArchetypeGarmentPiece.IBlock {
  return AutoMovieArchetypeGarmentChart.panel({
    ...piece,
    innerDarts: [...(piece.innerDarts ?? []), innerDart],
  });
}
