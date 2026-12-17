import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeIceHockeyStick } from "../../sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";
import { declareIceHockeyStick } from "./declareIceHockeyStick";

/** Draw and compile an ice hockey stick. */
export function createIceHockeyStickArchetype(
  params: AutoMovieArchetypeIceHockeyStick.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeIceHockeyStick.Affordance,
  AutoMovieArchetypeIceHockeyStick.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    fixed: params,
    bands: STICK_BUILD_BANDS.iceHockey,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareIceHockeyStick(dimensions.value, params.id),
  );
}
