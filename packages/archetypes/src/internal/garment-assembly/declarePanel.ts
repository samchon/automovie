import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

/** Direct ports along the final chart, including the lips of inside openings. */
export function declarePanel(piece: D.IPiece): G.IBlock {
  const ports: Record<string, G.IPort> = Object.create(null);
  const add = (edge: string, when?: D.IPresence): void => {
    ports[edge] = {
      spans: [{ panel: piece.id, edge, from: 0, to: 1, ...(when && { when }) }],
      runs: [{ piece: piece.id, run: edge, ...(when && { when }) }],
    };
  };
  for (const run of piece.runs) add(run.id, run.when);
  for (const opening of piece.openings ?? [])
    for (const lip of opening.legs) add(lip.id, opening.when);
  return { pieces: [piece], ports };
}
