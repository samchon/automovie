import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeStick } from "../../models/sport/equipment/AutoMovieArchetypeStick";
import { STICK_PRODUCERS } from "./STICK_PRODUCERS";

/** Reads a saved stick recipe using its canonical producer. */
export function createStickArchetype(
  params: AutoMovieArchetypeStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStick.Affordance,
  AutoMovieArchetypeStick.Dimension
> {
  switch (params.kind) {
    case "iceHockey":
      return STICK_PRODUCERS.iceHockey(params, seed);
    case "fieldHockey":
      return STICK_PRODUCERS.fieldHockey(params, seed);
    case "lacrosse":
      return STICK_PRODUCERS.lacrosse(params, seed);
    case "cricketBat":
      return STICK_PRODUCERS.cricketBat(params, seed);
  }
}
