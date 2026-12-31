import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { declarePanel } from "./declarePanel";

/** Add a wedge dart to a run of a piece. */
export function declareDart({
  piece,
  ...dart
}: AutoMovieArchetypeGarmentPiece.IDart): AutoMovieArchetypeGarmentPiece.IBlock {
  return declarePanel({
    ...piece,
    darts: [...(piece.darts ?? []), dart],
  });
}
