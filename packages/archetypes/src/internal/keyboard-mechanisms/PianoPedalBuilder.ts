import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/**
 * The upright piano builder that owns the cabinet and its pedal.
 */
export type PianoPedalBuilder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
>;
