import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { wickPracticalLightConstruction } from "./wickPracticalLightConstruction";

import type { AutoMovieArchetypeFireTorch } from "../../props/AutoMovieArchetypeFireTorch";

/** Build a decorative period torch upright along model `+Y`. */
export function createFireTorchArchetype(
  params: AutoMovieArchetypeFireTorch.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFireTorch.Affordance,
  AutoMovieArchetypeFireTorch.Dimension
> {
  return wickPracticalLightConstruction("fireTorch", params, seed);
}
