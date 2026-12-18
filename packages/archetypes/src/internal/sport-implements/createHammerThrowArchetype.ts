import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeHammerThrow } from "../../models/sport/equipment/AutoMovieArchetypeHammerThrow";
import { HAMMER_THROW_BANDS } from "./HAMMER_THROW_BANDS";
import { HAMMER_THROW_UNITS } from "./HAMMER_THROW_UNITS";
import { declareHammerThrow } from "./declareHammerThrow";

/** Draw and compile a throwing hammer, the men's or the women's. */
export function createHammerThrowArchetype(
  params: AutoMovieArchetypeHammerThrow.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeHammerThrow.Affordance,
  AutoMovieArchetypeHammerThrow.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeHammerThrow.Dimension,
    { kind: AutoMovieArchetypeHammerThrow.Kind }
  >({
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareHammerThrow(dimensions.value, params.id),
  );
}
