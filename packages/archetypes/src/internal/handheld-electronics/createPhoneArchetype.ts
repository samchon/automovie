import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import { PHONE_BUILD } from "./PHONE_BUILD";
import { PHONE_COLORS } from "./PHONE_COLORS";
import { PHONE_MODELS } from "./PHONE_MODELS";
import { declarePhone } from "./declarePhone";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright smartphone facing model `+Z`. */
export function createPhoneArchetype(
  params: AutoMovieArchetypePhone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypePhone.Dimension
> {
  return declarePhone(
    {
      type: "model",
      ...(params.location === undefined ? {} : { location: params.location }),
      id: params.id ?? "device",
      draw: drawHandheldDevice<AutoMovieArchetypePhone.Dimension>(
        "phone",
        HANDHELD_DEVICE_UNITS,
        PHONE_MODELS,
        params,
        seed,
      ),
    },
    { ...PHONE_BUILD, ...params.build },
    { ...PHONE_COLORS, ...params.colors },
  );
}
