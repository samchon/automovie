import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";

/** The practical light a saved recipe names. */
export function createLightArchetype(
  producers: Readonly<AutoMovieArchetypeLight.IProducers>,
  params: AutoMovieArchetypeLight.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLight.Affordance,
  AutoMovieArchetypeLight.Dimension
> {
  switch (params.kind) {
    case "candle":
      return producers.candle(params, seed);
    case "fireTorch":
      return producers.fireTorch(params, seed);
    case "pendant":
      return producers.pendant(params, seed);
    case "lantern":
      return producers.lantern(params, seed);
    case "floorLamp":
      return producers.floorLamp(params, seed);
    case "tableLamp":
      return producers.tableLamp(params, seed);
  }
}
