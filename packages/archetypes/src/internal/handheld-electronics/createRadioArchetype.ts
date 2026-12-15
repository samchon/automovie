import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeDevice } from "../../props/instrument/AutoMovieArchetypeDevice";
import { AutoMovieArchetypeRadio } from "../../props/instrument/AutoMovieArchetypeRadio";
import { fullFaceHandheldDevice } from "./fullFaceHandheldDevice";

/** Build a radio slab resting on its bottom edge, facing model `+Z`. */
export function createRadioArchetype(
  params: Omit<AutoMovieArchetypeRadio.IParams, "model"> & Pick<AutoMovieArchetypeDevice.IParams, "model"> = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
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
