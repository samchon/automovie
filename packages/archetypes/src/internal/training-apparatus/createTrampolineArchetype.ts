import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { takeStatedSizes } from "../authored-measures/takeStatedSizes";
import { TRAMPOLINE_BANDS } from "./TRAMPOLINE_BANDS";
import { TRAMPOLINE_MARGIN } from "./TRAMPOLINE_MARGIN";
import { TRAMPOLINE_UNITS } from "./TRAMPOLINE_UNITS";
import { declareTrampoline } from "./declareTrampoline";

/** Authored numbers of springs of a trampoline whose author counts none. */
const AUTHORED_SPRINGS: AutoMovieArchetypeTrampoline.ISprings = {
  side: 24,
  end: 12,
};

/** Declare a trampoline. */
export function createTrampolineArchetype(
  params: AutoMovieArchetypeTrampoline.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeTrampoline.Affordance,
  AutoMovieArchetypeTrampoline.Dimension
> {
  const { location, id, springs = AUTHORED_SPRINGS, ...fixed } = params;
  return declareTrampoline(
    takeStatedSizes<AutoMovieArchetypeTrampoline.Dimension>({
      family: "trampoline",
      units: TRAMPOLINE_UNITS,
      seed,
      fixed,
      limits: {
        railRadius: {
          required: true,
          minimum: 0,
          maximum: TRAMPOLINE_MARGIN / 2,
          open: "both",
          unit: "m",
          source: "Rail diameter inside the 385 mm frame margin.",
        },
        bedThickness: {
          required: true,
          minimum: 0,
          maximum: "height",
          open: "both",
          unit: "m",
          source: "Measured thickness of the suspended bed.",
        },
        mass: {
          required: true,
          minimum: 0,
          maximum: null,
          open: "minimum",
          unit: "kg",
          source: "Weighed installed apparatus.",
        },
      },
      bands: TRAMPOLINE_BANDS,
    }),
    { location, id, springs },
  );
}
