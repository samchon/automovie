import { AutoMovieArchetypeGarment } from "../../models/garment/AutoMovieArchetypeGarment";

export function addDart({ piece, ...dart }: AutoMovieArchetypeGarment.IDart): AutoMovieArchetypeGarment.IBlock {
  return AutoMovieArchetypeGarment.panel({ ...piece, darts: [...(piece.darts ?? []), dart] });
}
