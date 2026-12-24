import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { INSTRUMENT_PRODUCERS } from "./INSTRUMENT_PRODUCERS";

/** Declare the instrument of the kind the params name. */
export function createInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrument.Affordance,
  AutoMovieArchetypeInstrument.Dimension
> {
  switch (params.kind) {
    case "uprightPiano":
      return INSTRUMENT_PRODUCERS.uprightPiano(params, seed);
    case "guitar":
      return INSTRUMENT_PRODUCERS.guitar(params, seed);
    case "violin":
      return INSTRUMENT_PRODUCERS.violin(params, seed);
    case "bugle":
      return INSTRUMENT_PRODUCERS.bugle(params, seed);
    case "sideDrum":
      return INSTRUMENT_PRODUCERS.sideDrum(params, seed);
  }
}
