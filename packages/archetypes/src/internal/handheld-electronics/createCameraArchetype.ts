import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { CAMERA_BUILD } from "./CAMERA_BUILD";
import { CAMERA_MODELS } from "./CAMERA_MODELS";
import { CAMERA_UNITS } from "./CAMERA_UNITS";
import { CAMERA_VIEWFINDER } from "./CAMERA_VIEWFINDER";
import { declareCamera } from "./declareCamera";
import { drawHandheldDevice } from "./drawHandheldDevice";
import { CAMERA_COLORS } from "./CAMERA_COLORS";

/** An upright compact camera with the lens facing model `+Z`. */
export function createCameraArchetype(
  params: AutoMovieArchetypeCamera.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCamera.Affordance,
  AutoMovieArchetypeCamera.Dimension
> {
  // Of the two read bodies only the X100VI has a viewfinder.
  const viewfinder =
    params.sizes !== "specimen" && params.model === "x100vi"
      ? CAMERA_VIEWFINDER
      : CAMERA_BUILD.viewfinder;
  return declareCamera(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "device",
      draw: drawHandheldDevice<AutoMovieArchetypeCamera.Dimension>("camera", CAMERA_UNITS, CAMERA_MODELS, params, seed, {
        depth: {
          required: true,
          minimum: "thickness",
          maximum: null,
          open: "minimum",
          unit: "m",
          source: "The lens stands before the body.",
        },
      }),
    },
    { ...CAMERA_BUILD, viewfinder, ...params.build },
    { ...CAMERA_COLORS, ...params.colors },
  );
}
