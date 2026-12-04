import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { wick } from "./PracticalLightConstruction";

import { AutoMovieArchetypeCandle } from "../../props/AutoMovieArchetypeCandle";

export function createCandleArchetype(
  params: AutoMovieArchetypeCandle.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCandle.Affordance,
  AutoMovieArchetypeCandle.Dimension
> {
  return wick("candle", params, seed);
}
