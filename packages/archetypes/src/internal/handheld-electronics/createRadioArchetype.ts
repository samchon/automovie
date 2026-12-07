import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { fullFaceHandheldDevice } from "./fullFaceHandheldDevice";

import { AutoMovieArchetypeRadio } from "../../props/AutoMovieArchetypeRadio";

/** Build a radio slab resting on its bottom edge, facing model `+Z`. */
export function createRadioArchetype(
  params: AutoMovieArchetypeRadio.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRadio.Affordance,
  AutoMovieArchetypeRadio.Dimension
> {
  return fullFaceHandheldDevice(
    "walkieTalkie",
    "walkie-talkie",
    params,
    seed,
    "speaker",
  );
}
