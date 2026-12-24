import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrumentAccessory } from "../../models/music/AutoMovieArchetypeInstrumentAccessory";
import { createGuitarStrap } from "./createGuitarStrap";
import { createPlectrum } from "./createPlectrum";
import { createSaxophoneStrap } from "./createSaxophoneStrap";

/** Build one accessory through its own builder. */
export function createInstrumentAccessoryArchetype(
  params: AutoMovieArchetypeInstrumentAccessory.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInstrumentAccessory.Affordance,
  AutoMovieArchetypeInstrumentAccessory.Dimension
> {
  switch (params.kind) {
    case "guitarStrap":
      return createGuitarStrap(params, seed);
    case "saxophoneStrap":
      return createSaxophoneStrap(params, seed);
    case "plectrum":
      return createPlectrum(params, seed);
  }
}
