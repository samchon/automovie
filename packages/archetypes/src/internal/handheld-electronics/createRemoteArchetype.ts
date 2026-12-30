import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeRemote } from "../../models/props/instrument/AutoMovieArchetypeRemote";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { countLimit } from "../authored-measures/countLimit";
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
  const build = { ...REMOTE_BUILD, ...params.build };
  const { columns, rows } = build.keys;
  const sizing = drawHandheldDevice<AutoMovieArchetypeRemote.Dimension>(
    "remote", HANDHELD_DEVICE_UNITS, REMOTE_MODELS, params, seed,
  );
  const draw = {
    ...sizing,
    units: { ...sizing.units, columns: "" as const, rows: "" as const },
    fixed: { ...sizing.fixed, columns, rows },
    limits: {
      ...sizing.limits,
      columns: countLimit<AutoMovieArchetypeRemote.Dimension>(0, "Keys stand in whole columns.", MOST_COPIES),
      rows: countLimit<AutoMovieArchetypeRemote.Dimension>(0, "Keys stand in whole rows.", MOST_COPIES),
    },
  };
  return declareRemote(
    {
      type: "model",
      location: params.location,
      id: params.id ?? "device",
      draw,
    },
    build,
    { ...REMOTE_COLORS, ...params.colors },
  );
}
