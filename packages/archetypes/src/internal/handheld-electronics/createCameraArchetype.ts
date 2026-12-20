import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { declareCamera } from "./declareCamera";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright compact camera with the lens facing model `+Z`. */
export function createCameraArchetype(
  params: AutoMovieArchetypeCamera.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCamera.Affordance,
  AutoMovieArchetypeCamera.Dimension
> {
  return declareCamera({
    type: "model", location: params.location, id: params.id ?? "device",
    draw: drawHandheldDevice("camera", params, seed),
  });
}
