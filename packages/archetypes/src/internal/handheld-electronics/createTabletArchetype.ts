import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { fullFaceHandheldDevice } from "./fullFaceHandheldDevice";

import { AutoMovieArchetypeTablet } from "../../props/AutoMovieArchetypeTablet";

/** Build the tablet resting on its bottom edge with `screen` facing model `+Z`. */
export function createTabletArchetype(
  params: AutoMovieArchetypeTablet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTablet.Affordance,
  AutoMovieArchetypeTablet.Dimension
> {
  return fullFaceHandheldDevice("tablet", "tablet", params, seed, "screen");
}
