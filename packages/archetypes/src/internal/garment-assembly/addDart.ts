import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import { declarePanel } from "./declarePanel";

export function addDart({ piece, ...dart }: G.IDart): G.IBlock {
  return declarePanel({ ...piece, darts: [...(piece.darts ?? []), dart] });
}
