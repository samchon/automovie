import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDevice } from "../../props/AutoMovieArchetypeDevice";
import { AutoMovieArchetypeTablet } from "../../props/AutoMovieArchetypeTablet";
import { fullFaceHandheldDevice } from "./fullFaceHandheldDevice";

/** Build the tablet resting on its bottom edge with `screen` facing model `+Z`. */
export function createTabletArchetype(
  params: Omit<AutoMovieArchetypeTablet.IParams, "model"> & Pick<AutoMovieArchetypeDevice.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeTablet.Affordance,
  AutoMovieArchetypeTablet.Dimension
> {
  return fullFaceHandheldDevice("tablet", "tablet", params, seed, "screen");
}
