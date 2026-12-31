import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { declarePanel } from "./declarePanel";

/** Add a double-pointed dart inside a piece. */
export function declareInnerDart({
  piece,
  ...innerDart
}: AutoMovieArchetypeGarmentPiece.IInnerDart): AutoMovieArchetypeGarmentPiece.IBlock {
  return declarePanel({
    ...piece,
    innerDarts: [...(piece.innerDarts ?? []), innerDart],
  });
}
