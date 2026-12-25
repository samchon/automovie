import type { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";

/**
 * What an escalator is made to where its author states nothing. All but the
 * pitch is estimated: three horizontal steps are 1200 mm (KONE 5.7).
 */
export const ESCALATOR_BUILD: AutoMovieArchetypeEscalator.IBuild = {
  pitch: 0.4,
  turn: 0.35,
  skirt: { above: 0.25, thickness: 0.02, gap: 0.005 },
  balustrade: { thickness: 0.01, opacity: 0.3 },
};
