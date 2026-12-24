import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeIceHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeIceHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { declareIceHockeyStick } from "./declareIceHockeyStick";
import { drawStick } from "./drawStick";

/** Declare an ice hockey stick. */
export function createIceHockeyStickArchetype(
  params: AutoMovieArchetypeIceHockeyStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeIceHockeyStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  return declareIceHockeyStick(drawStick("iceHockey", params, seed), params);
}
