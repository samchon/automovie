import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { wick } from "./PracticalLightConstruction";

import { AutoMovieArchetypeFireTorch } from "../../props/AutoMovieArchetypeFireTorch";

export function createFireTorchArchetype(
  params: AutoMovieArchetypeFireTorch.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFireTorch.Affordance,
  AutoMovieArchetypeFireTorch.Dimension
> {
  return wick("fireTorch", params, seed);
}
