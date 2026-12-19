import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { declareGuitar } from "../stringed-instruments/declareGuitar";
import { drawInstrument } from "./drawInstrument";

/** A steel-string guitar with numbered fret and string contacts. */
export function createGuitarArchetype(
  params: AutoMovieArchetypeGuitar.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeGuitar.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawInstrument("guitar", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareGuitar(dimensions.value, params.id));
}
