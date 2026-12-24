import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeFieldHockeyStick } from "../../models/sport/equipment/AutoMovieArchetypeFieldHockeyStick";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { declareFieldHockeyStick } from "./declareFieldHockeyStick";
import { drawStick } from "./drawStick";

/** Declare a field hockey stick. */
export function createFieldHockeyStickArchetype(
  params: AutoMovieArchetypeFieldHockeyStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFieldHockeyStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  return declareFieldHockeyStick(
    drawStick("fieldHockey", params, seed),
    params,
  );
}
