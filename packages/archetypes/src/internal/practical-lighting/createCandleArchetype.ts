import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { wick } from "./PracticalLightConstruction";

import { AutoMovieArchetypeCandle } from "../../props/AutoMovieArchetypeCandle";

/** Build a cylindrical candle with its base at Y zero and wick toward `+Y`. */
export function createCandleArchetype(
  params: AutoMovieArchetypeCandle.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeCandle.Affordance,
  AutoMovieArchetypeCandle.Dimension
> {
  return wick("candle", params, seed);
}
