import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";

/** Add a wedge dart to a run of a piece. */
export function declareDart({
  piece,
  ...dart
}: AutoMovieArchetypeGarmentPiece.IDart): AutoMovieArchetypeGarmentPiece.IBlock {
  return AutoMovieArchetypeGarmentChart.panel({
    ...piece,
    darts: [...(piece.darts ?? []), dart],
  });
}
