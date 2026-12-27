import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCamera } from "../../models/props/instrument/AutoMovieArchetypeCamera";
import { CAMERA_BUILD } from "./CAMERA_BUILD";
import { CAMERA_COLORS } from "./CAMERA_COLORS";
import { CAMERA_MODELS } from "./CAMERA_MODELS";
import { CAMERA_MODEL_BUILDS } from "./CAMERA_MODEL_BUILDS";
import { CAMERA_UNITS } from "./CAMERA_UNITS";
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
  const published =
    params.sizes === "specimen" || params.model === undefined
      ? undefined
      : CAMERA_MODEL_BUILDS[params.model];
  return declareCamera(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "device",
      draw: drawHandheldDevice<AutoMovieArchetypeCamera.Dimension>(
        "camera",
        CAMERA_UNITS,
        CAMERA_MODELS,
        params,
        seed,
        {
          depth: {
            required: true,
            minimum: "thickness",
            maximum: null,
            open: "minimum",
            unit: "m",
            source: "The lens stands before the body.",
          },
        },
      ),
    },
    { ...CAMERA_BUILD, ...published, ...params.build },
    { ...CAMERA_COLORS, ...params.colors },
  );
}
