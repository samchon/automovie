import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSiegeEngine } from "../../models/weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_ENGINE_UNITS } from "../stage-mechanisms/SIEGE_ENGINE_UNITS";
import { SIEGE_BANDS } from "./SIEGE_BANDS";
import { declareSiegeEngine } from "./declareSiegeEngine";

/** Draw and compile a trebuchet or a mangonel. */
export function createSiegeEngineArchetype(
  params: AutoMovieArchetypeSiegeEngine.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSiegeEngine.Affordance,
  AutoMovieArchetypeSiegeEngine.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "siegeEngine",
    units: SIEGE_ENGINE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          trebuchet: { bands: SIEGE_BANDS.trebuchet },
          mangonel: { bands: SIEGE_BANDS.mangonel },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareSiegeEngine(dimensions.value, params.kind, params.id),
  );
}
