import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { hingedStorageMechanisms } from "./hingedStorageMechanisms";

import type { AutoMovieArchetypeHingedCabinet } from "../../furniture/AutoMovieArchetypeHingedCabinet";

/** Build a wardrobe or a single-tier locker. */
export function createHingedCabinetArchetype(
  params: AutoMovieArchetypeHingedCabinet.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeHingedCabinet.Dimension
> {
  return hingedStorageMechanisms(params.kind, params, seed);
}
