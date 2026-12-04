import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { create as instrumentBuildCreate } from "./InstrumentBuild";

import { uprightPiano } from "../keyboard-mechanisms/KeyboardConstruction";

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
    uprightPiano,
  );
}
