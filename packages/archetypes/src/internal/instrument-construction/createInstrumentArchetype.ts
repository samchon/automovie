import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { createBugleArchetype } from "./createBugleArchetype";
import { createGuitarArchetype } from "./createGuitarArchetype";
import { createSideDrumArchetype } from "./createSideDrumArchetype";
import { createUprightPianoArchetype } from "./createUprightPianoArchetype";
import { createViolinArchetype } from "./createViolinArchetype";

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
      return createUprightPianoArchetype(params, seed);
    case "guitar":
      return createGuitarArchetype(params, seed);
    case "violin":
      return createViolinArchetype(params, seed);
    case "bugle":
      return createBugleArchetype(params, seed);
    case "sideDrum":
      return createSideDrumArchetype(params, seed);
  }
}
