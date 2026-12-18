import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import { declareIceHockeyStick } from "./declareIceHockeyStick";
import { drawStick } from "./drawStick";

/** Draw and compile an ice hockey stick. */
export function createIceHockeyStickArchetype(
  params: AutoMovieArchetypeIceHockeyStick.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeIceHockeyStick.Affordance,
  AutoMovieArchetypeIceHockeyStick.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStick("iceHockey", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareIceHockeyStick(dimensions.value, params.id),
  );
}
