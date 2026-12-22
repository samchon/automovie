import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { TRAMPOLINE_BANDS } from "./TRAMPOLINE_BANDS";
import { TRAMPOLINE_MARGIN } from "./TRAMPOLINE_MARGIN";
import { TRAMPOLINE_UNITS } from "./TRAMPOLINE_UNITS";
import { declareTrampoline } from "./declareTrampoline";

/** Declare a trampoline. */
export function createTrampolineArchetype(
  params: AutoMovieArchetypeTrampoline.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const { location, id, ...fixed } = params;
  return declareTrampoline({
    family: "trampoline",
    units: TRAMPOLINE_UNITS,
    seed,
    fixed,
    limits: {
      railRadius: { required: true, minimum: 0, maximum: TRAMPOLINE_MARGIN / 2, open: "both", unit: "m", source: "Rail diameter inside the 385 mm frame margin." },
      bedThickness: { required: true, minimum: 0, maximum: "height", open: "both", unit: "m", source: "Measured thickness of the suspended bed." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Weighed installed apparatus." },
    },
    bands: TRAMPOLINE_BANDS,
  }, { location, id });
}
