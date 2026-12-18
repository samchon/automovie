import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { createBugleArchetype } from "./createBugleArchetype";
import { createGuitarArchetype } from "./createGuitarArchetype";
import { createSideDrumArchetype } from "./createSideDrumArchetype";
import { createUprightPianoArchetype } from "./createUprightPianoArchetype";
import { createViolinArchetype } from "./createViolinArchetype";

/** The canonical producer for each saved instrument kind. */
export const INSTRUMENT_PRODUCERS: Readonly<AutoMovieArchetypeInstrument.IProducers> =
  {
    uprightPiano: createUprightPianoArchetype,
    guitar: createGuitarArchetype,
    violin: createViolinArchetype,
    sideDrum: createSideDrumArchetype,
    bugle: createBugleArchetype,
  };
