import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createDrumstick as createDrumstickImplementation } from "./createDrumstick";

import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

export function createDrumstickInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.ICreateDrumstickParams = {},
): AutoMovieArchetype<"grip" | "face", never> {
  return createDrumstickImplementation(params);
}
