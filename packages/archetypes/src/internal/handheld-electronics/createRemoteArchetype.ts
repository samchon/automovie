import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { REMOTE_BUILD } from "./REMOTE_BUILD";
import { declareRemote } from "./declareRemote";
import { drawHandheldDevice } from "./drawHandheldDevice";
import { REMOTE_COLORS } from "./REMOTE_COLORS";

/** An upright remote control facing model `+Z`. */
export function createRemoteArchetype(
  params: AutoMovieArchetypeRemote.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRemote.Affordance,
  AutoMovieArchetypeDevice.Dimension
> {
  return declareRemote(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "device",
      draw: drawHandheldDevice("remote", params, seed),
    },
    { ...REMOTE_BUILD, ...params.build },
    { ...REMOTE_COLORS, ...params.colors },
  );
}
