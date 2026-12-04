import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { servingTray } from "./TrayConstruction";

import { AutoMovieArchetypeServingTray } from "../../props/AutoMovieArchetypeServingTray";

export function createServingTrayArchetype(
  params: AutoMovieArchetypeServingTray.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeServingTray.Affordance,
  AutoMovieArchetypeServingTray.Dimension
> {
  return servingTray(params, seed);
}
