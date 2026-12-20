import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { HANDHELD_DEVICE_MODELS } from "./HANDHELD_DEVICE_MODELS";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";

/** Select a complete device including its measured mass. */
export function drawHandheldDevice(
  kind: AutoMovieArchetypeDevice.Kind,
  params: Omit<AutoMovieArchetypeDevice.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeDevice.Dimension> {
  const catalogue = (
    models: Readonly<Record<string, AutoMovieArchetypeDevice.Figures>>,
  ): IAutoMovieModelOption<AutoMovieArchetypeDevice.Dimension> => ({
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(models).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
  });
  return {
    family: "device",
    units: HANDHELD_DEVICE_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          phone: catalogue(HANDHELD_DEVICE_MODELS.phone),
          camera: catalogue(HANDHELD_DEVICE_MODELS.camera),
          remote: catalogue(HANDHELD_DEVICE_MODELS.remote),
          tablet: catalogue(HANDHELD_DEVICE_MODELS.tablet),
          walkieTalkie: catalogue(HANDHELD_DEVICE_MODELS.walkieTalkie),
        },
      },
    },
  };
}
