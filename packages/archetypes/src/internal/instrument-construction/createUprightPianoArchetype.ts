import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeUprightPiano } from "../../models/music/AutoMovieArchetypeUprightPiano";
import { declareUprightPiano } from "../keyboard-mechanisms/declareUprightPiano";
import { drawInstrument } from "./drawInstrument";

/** An upright piano with articulating keys, fallboard and damper pedal. */
export function createUprightPianoArchetype(
  params: AutoMovieArchetypeUprightPiano.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeUprightPiano.Affordance,
  AutoMovieArchetypeUprightPiano.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawInstrument("uprightPiano", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareUprightPiano(dimensions.value, params.id),
  );
}
