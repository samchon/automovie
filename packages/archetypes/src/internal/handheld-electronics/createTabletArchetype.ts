import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { fullFace } from "./HandheldDevice";

import { AutoMovieArchetypeTablet } from "../../props/AutoMovieArchetypeTablet";

export function createTabletArchetype(
  params: AutoMovieArchetypeTablet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTablet.Affordance,
  AutoMovieArchetypeTablet.Dimension
> {
  return fullFace("tablet", "tablet", params, seed, "screen");
}
