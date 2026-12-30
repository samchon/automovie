import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";

export function addDart({ piece, ...dart }: G.IDart): G.IBlock {
  return G.panel({ ...piece, darts: [...(piece.darts ?? []), dart] });
}
