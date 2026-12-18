import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLight } from "../../models/props/household/AutoMovieArchetypeLight";
import { createCandleArchetype } from "./createCandleArchetype";
import { createFireTorchArchetype } from "./createFireTorchArchetype";
import { createLanternArchetype } from "./createLanternArchetype";
import { createPendantLampArchetype } from "./createPendantLampArchetype";
import { createStandingLampArchetype } from "./createStandingLampArchetype";

/** The practical light a saved recipe names. */
export function createLightArchetype(
  params: AutoMovieArchetypeLight.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLight.Affordance,
  AutoMovieArchetypeLight.Dimension
> {
  switch (params.kind) {
    case "candle":
      return createCandleArchetype(params, seed);
    case "fireTorch":
      return createFireTorchArchetype(params, seed);
    case "pendant":
      return createPendantLampArchetype(params, seed);
    case "lantern":
      return createLanternArchetype(params, seed);
    case "floorLamp":
    case "tableLamp":
    default:
      return createStandingLampArchetype({ ...params, kind: params.kind }, seed);
  }
}
