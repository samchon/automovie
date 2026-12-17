import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeCricketBat } from "../../sport/equipment/AutoMovieArchetypeCricketBat";
import { STICK_BUILD_BANDS } from "./STICK_BUILD_BANDS";
import { STICK_BUILD_UNITS } from "./STICK_BUILD_UNITS";
import { declareCricketBat } from "./declareCricketBat";

/** Draw and compile a cricket bat. */
export function createCricketBatArchetype(
  params: AutoMovieArchetypeCricketBat.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCricketBat.Affordance,
  AutoMovieArchetypeCricketBat.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "stick",
    units: STICK_BUILD_UNITS,
    seed,
    fixed: params,
    bands: STICK_BUILD_BANDS.cricketBat,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCricketBat(dimensions.value, params.id),
  );
}
