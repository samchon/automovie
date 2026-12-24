import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { declareCricketBat } from "./declareCricketBat";
import { drawStick } from "./drawStick";

/** Declare a cricket bat. */
export function createCricketBatArchetype(
  params: AutoMovieArchetypeCricketBat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCricketBat.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  return declareCricketBat(drawStick("cricketBat", params, seed), params);
}
