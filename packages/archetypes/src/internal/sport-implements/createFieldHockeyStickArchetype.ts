import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { declareFieldHockeyStick } from "./declareFieldHockeyStick";
import { drawStick } from "./drawStick";

/** Draw and compile a field hockey stick. */
export function createFieldHockeyStickArchetype(
  params: AutoMovieArchetypeFieldHockeyStick.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  AutoMovieArchetypeFieldHockeyStick.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStick("fieldHockey", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFieldHockeyStick(dimensions.value, params.id),
  );
}
