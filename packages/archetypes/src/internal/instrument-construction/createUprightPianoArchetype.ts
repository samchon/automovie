import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createInstrumentBuild as instrumentBuildCreate } from "./createInstrumentBuild";

import { uprightPianoKeyboardConstruction } from "../keyboard-mechanisms/uprightPianoKeyboardConstruction";

import { AutoMovieArchetypeUprightPiano } from "../../music/AutoMovieArchetypeUprightPiano";

/** An upright piano with articulating keys, fallboard and damper pedal. */
export function createUprightPianoArchetype(
  params: AutoMovieArchetypeUprightPiano.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeUprightPiano.Affordance,
  AutoMovieArchetypeUprightPiano.Dimension
> {
  return instrumentBuildCreate<AutoMovieArchetypeUprightPiano.Affordance>(
    "uprightPiano",
    "upright piano",
    params,
    seed,
    uprightPianoKeyboardConstruction,
  );
}
