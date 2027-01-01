import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";
import { openingSlit } from "./openingSlit";

/** Add an explicit opening or a symbolic pocket-mouth slit to a piece. */
export function declareOpening(params: AutoMovieArchetypeGarmentPiece.IOpeningInput): AutoMovieArchetypeGarmentPiece.IBlock {
  if ("mouth" in params) {
    const { piece, ...slit } = params;
    return AutoMovieArchetypeGarmentChart.panel({
      ...piece,
      openings: [...(piece.openings ?? []), openingSlit(slit)],
    });
  }
  const { piece, ...opening } = params;
  return AutoMovieArchetypeGarmentChart.panel({
    ...piece,
    openings: [...(piece.openings ?? []), opening],
  });
}
