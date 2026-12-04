import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { createCymbal as createCymbalImplementation } from "./createCymbal";

import type { AutoMovieArchetypeInstrument } from "../../music/AutoMovieArchetypeInstrument";

/** A stationary 16-inch crash cymbal on a straight tripod stand. */
export function createCymbalInstrumentArchetype(
  params: AutoMovieArchetypeInstrument.ICreateCymbalParams = {},
): AutoMovieArchetype<"edge" | "bell", never> {
  return createCymbalImplementation(params);
}
