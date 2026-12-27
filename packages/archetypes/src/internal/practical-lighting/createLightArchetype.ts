import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeFireTorch } from "../../models/props/equipment/AutoMovieArchetypeFireTorch";
import { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { AutoMovieArchetypeCandle } from "../../models/props/household/AutoMovieArchetypeCandle";
import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { AutoMovieArchetypePendantLamp } from "../../models/props/household/AutoMovieArchetypePendantLamp";
import { AutoMovieArchetypeStandingLamp } from "../../models/props/household/AutoMovieArchetypeStandingLamp";

/** The practical light a saved recipe names. */
export function createLightArchetype(
  params: AutoMovieArchetypeLight.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLight.Affordance,
  AutoMovieArchetypeLight.Dimension
> {
  switch (params.kind) {
    case "candle":
      return AutoMovieArchetypeCandle.create(params, seed);
    case "fireTorch":
      return AutoMovieArchetypeFireTorch.create(params, seed);
    case "pendant":
      return AutoMovieArchetypePendantLamp.create(params, seed);
    case "lantern":
      return AutoMovieArchetypeLantern.create(params, seed);
    case "floorLamp":
    case "tableLamp":
      return AutoMovieArchetypeStandingLamp.create(params, seed);
  }
}
