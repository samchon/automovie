import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";

/** What an escalator is made to where its author states nothing: authored. */
export const ESCALATOR_BUILD: AutoMovieArchetypeEscalator.IBuild = {
  turn: 0.35,
  skirt: { above: 0.25, thickness: 0.02, gap: 0.005 },
};
