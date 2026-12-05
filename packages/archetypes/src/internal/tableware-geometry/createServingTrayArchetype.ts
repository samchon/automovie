import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { servingTrayTrayConstruction } from "./servingTrayTrayConstruction";

import { AutoMovieArchetypeServingTray } from "../../props/AutoMovieArchetypeServingTray";

/**
 * A low serving tray with a real floor and side grips at its short ends, a
 * flat-hand hold under its centre and a glass socket on its floor.
 */
export function createServingTrayArchetype(
  params: AutoMovieArchetypeServingTray.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeServingTray.Affordance,
  AutoMovieArchetypeServingTray.Dimension
> {
  return servingTrayTrayConstruction(params, seed);
}
