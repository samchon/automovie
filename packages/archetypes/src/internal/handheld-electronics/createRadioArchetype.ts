import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { fullFace } from "./HandheldDevice";

import { AutoMovieArchetypeRadio } from "../../props/AutoMovieArchetypeRadio";

export function createRadioArchetype(
  params: AutoMovieArchetypeRadio.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRadio.Affordance,
  AutoMovieArchetypeRadio.Dimension
> {
  return fullFace(
    "walkieTalkie",
    "walkie-talkie",
    params,
    seed,
    "speaker",
  );
}
