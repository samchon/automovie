import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { declareCamera } from "./declareCamera";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright compact camera with the lens facing model `+Z`. */
export function createCameraArchetype(
  params: AutoMovieArchetypeCamera.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCamera.Affordance,
  AutoMovieArchetypeCamera.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawHandheldDevice("camera", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareCamera(dimensions.value, params.id));
}
