import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLariat } from "../../models/sport/equipment/AutoMovieArchetypeLariat";
import { LARIAT_UNITS } from "./LARIAT_UNITS";
import { declareLariat } from "./declareLariat";

/** Declare a lariat laid open on the floor. */
export function createLariatArchetype(
  params: AutoMovieArchetypeLariat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLariat.Affordance,
  AutoMovieArchetypeLariat.Dimension
> {
  return declareLariat({
      family: "lariat",
      units: LARIAT_UNITS,
      seed,
      limits: {
        length: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure length in metres." },
        diameter: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure diameter in metres." },
        loop: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure loop in metres." },
        spoke: { unit: "m", minimum: 0, open: "minimum", maximum: null, required: true, source: "Measure spoke in metres." },
        mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
      },
      fixed: params,
    }, params);
}
