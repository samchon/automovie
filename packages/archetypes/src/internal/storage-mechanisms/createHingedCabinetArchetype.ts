import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { hinged } from "./StorageMechanisms";

import { AutoMovieArchetypeHingedCabinet } from "../../furniture/AutoMovieArchetypeHingedCabinet";

/** Build a wardrobe or a single-tier locker. */
export function createHingedCabinetArchetype(
  params: AutoMovieArchetypeHingedCabinet.IParams,
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeHingedCabinet.Affordance,
  AutoMovieArchetypeHingedCabinet.Dimension
> {
  return hinged(params.kind, params, seed);
}
