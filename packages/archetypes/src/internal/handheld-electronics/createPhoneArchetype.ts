import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypePhone } from "../../models/props/instrument/AutoMovieArchetypePhone";
import { PHONE_BUILD } from "./PHONE_BUILD";
import { declarePhone } from "./declarePhone";
import { drawHandheldDevice } from "./drawHandheldDevice";
import { PHONE_COLORS } from "./PHONE_COLORS";

/** An upright smartphone facing model `+Z`. */
export function createPhoneArchetype(
  params: AutoMovieArchetypePhone.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePhone.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  return declarePhone(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "device",
      draw: drawHandheldDevice("phone", params, seed),
    },
    { ...PHONE_BUILD, ...params.build },
    { ...PHONE_COLORS, ...params.colors },
  );
}
