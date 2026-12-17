import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/** One admitted instrument and the draw records needed for full publication. */
export interface IInstrumentDraw {
  readonly draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeInstrument.Dimension>;
  readonly dimensions: Partial<Record<AutoMovieArchetypeInstrument.Dimension, number>>;
}
