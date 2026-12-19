import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { HANDHELD_DEVICE_BANDS } from "./HANDHELD_DEVICE_BANDS";
import { HANDHELD_DEVICE_MODELS } from "./HANDHELD_DEVICE_MODELS";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";

/**
 * The dimensions of a handheld device. A phone and a remote take them from
 * bands, every other kind from one of its read models whole.
 */
export function drawHandheldDevice(
  kind: AutoMovieArchetypeDevice.Kind,
  params: Omit<AutoMovieArchetypeDevice.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeDevice.Dimension,
  {
    kind: AutoMovieArchetypeDevice.Kind;
    model?: AutoMovieArchetypeDevice.Model;
  }
> {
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
          phone: { bands: HANDHELD_DEVICE_BANDS.phone },
          camera: catalogue(HANDHELD_DEVICE_MODELS.camera),
          remote: { bands: HANDHELD_DEVICE_BANDS.remote },
          tablet: catalogue(HANDHELD_DEVICE_MODELS.tablet),
          walkieTalkie: catalogue(HANDHELD_DEVICE_MODELS.walkieTalkie),
        },
      },
    },
  };
}
