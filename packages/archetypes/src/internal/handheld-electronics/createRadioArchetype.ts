import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeRadio } from "../../models/props/instrument/AutoMovieArchetypeRadio";
import { declareFacedDevice } from "./declareFacedDevice";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright two-way radio with its `speaker` facing model `+Z`. */
export function createRadioArchetype(
  params: AutoMovieArchetypeRadio.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeRadio.Affordance,
  AutoMovieArchetypeRadio.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandheldDevice("walkieTalkie", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareFacedDevice(dimensions.value, params.id, "walkie-talkie", "speaker"),
  );
}
