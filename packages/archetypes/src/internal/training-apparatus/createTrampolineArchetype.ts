import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTrampoline } from "../../models/gym/AutoMovieArchetypeTrampoline";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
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
  const { location, id, springs = AUTHORED_SPRINGS, cloth, ...fixed } = params;
  return declareTrampoline(
    {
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
        dip: authoredLimit("m", "The bed goes down under a jumper."),
      },
      bands: TRAMPOLINE_BANDS,
      laws: {
        dip: difference(quantity<AutoMovieArchetypeTrampoline.Dimension>("height"), quantity("bedThickness")),
      },
      constraints: [
        {
          terms: { dip: 1, bedThickness: 1, height: -1 },
          maximum: 0,
          reason: "The bed goes no lower than the floor.",
        },
      ],
    },
    { location, id, springs, cloth },
  );
}
