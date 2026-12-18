import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCricketBat } from "../../models/sport/equipment/AutoMovieArchetypeCricketBat";
import { declareCricketBat } from "./declareCricketBat";
import { drawStick } from "./drawStick";

/** Draw and compile a cricket bat. */
export function createCricketBatArchetype(
  params: AutoMovieArchetypeCricketBat.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCricketBat.Affordance,
  AutoMovieArchetypeCricketBat.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStick("cricketBat", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareCricketBat(dimensions.value, params.id),
  );
}
