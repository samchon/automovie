import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createViolinBow as createViolinBowImplementation } from "./createViolinBow";

import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

export function createViolinBowInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.ICreateViolinBowParams = {},
): AutoMovieArchetype<"grip" | "hairFrog" | "hairTip", never> {
  return createViolinBowImplementation(params);
}
