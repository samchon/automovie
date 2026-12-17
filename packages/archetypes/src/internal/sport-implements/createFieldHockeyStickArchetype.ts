import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeFieldHockeyStick } from "../../sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";
import { declareFieldHockeyStick } from "./declareFieldHockeyStick";

/** Draw and compile a field hockey stick. */
export function createFieldHockeyStickArchetype(
  params: AutoMovieArchetypeFieldHockeyStick.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  AutoMovieArchetypeFieldHockeyStick.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    fixed: params,
    bands: STICK_BUILD_BANDS.fieldHockey,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFieldHockeyStick(dimensions.value, params.id),
  );
}
