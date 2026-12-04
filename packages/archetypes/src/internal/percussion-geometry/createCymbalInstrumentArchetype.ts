import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createCymbal as createCymbalImplementation } from "./createCymbal";

import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

export function createCymbalInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.ICreateCymbalParams = {},
): AutoMovieArchetype<"edge" | "bell", never> {
  return createCymbalImplementation(params);
}
