import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { declarePhone } from "./declarePhone";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright smartphone facing model `+Z`. */
export function createPhoneArchetype(
  params: AutoMovieArchetypePhone.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypePhone.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandheldDevice("phone", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declarePhone(dimensions.value, params.id));
}
