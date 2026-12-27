import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import { REMOTE_BUILD } from "./REMOTE_BUILD";
import { REMOTE_COLORS } from "./REMOTE_COLORS";
import { REMOTE_MODELS } from "./REMOTE_MODELS";
import { declareRemote } from "./declareRemote";
import { drawHandheldDevice } from "./drawHandheldDevice";

/** An upright remote control facing model `+Z`. */
export function createRemoteArchetype(
  params: AutoMovieArchetypeRemote.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRemote.Affordance,
  AutoMovieArchetypeRemote.Dimension
> {
  return declareRemote(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "device",
      draw: drawHandheldDevice<AutoMovieArchetypeRemote.Dimension>(
        "remote",
        HANDHELD_DEVICE_UNITS,
        REMOTE_MODELS,
        params,
        seed,
      ),
    },
    { ...REMOTE_BUILD, ...params.build },
    { ...REMOTE_COLORS, ...params.colors },
  );
}
