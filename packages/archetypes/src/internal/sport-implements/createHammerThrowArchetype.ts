import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { HAMMER_THROW_BANDS } from "./HAMMER_THROW_BANDS";
import { HAMMER_THROW_UNITS } from "./HAMMER_THROW_UNITS";
import { declareHammerThrow } from "./declareHammerThrow";

/** Declare a throwing hammer, the men's or the women's. */
export function createHammerThrowArchetype(
  params: AutoMovieArchetypeHammerThrow.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeHammerThrow.Affordance,
  AutoMovieArchetypeHammerThrow.Dimension
> {
  return declareHammerThrow({
    family: "hammerThrow",
    units: HAMMER_THROW_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          men: { bands: HAMMER_THROW_BANDS.men },
          women: { bands: HAMMER_THROW_BANDS.women },
        },
      },
    },
  }, params);
}
