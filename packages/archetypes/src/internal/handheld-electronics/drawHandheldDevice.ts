import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeDevice } from "../../models/props/instrument/AutoMovieArchetypeDevice";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { HANDHELD_DEVICE_MODELS } from "./HANDHELD_DEVICE_MODELS";
import { HANDHELD_DEVICE_UNITS } from "./HANDHELD_DEVICE_UNITS";
import type { IHandheldDeviceInputs } from "./IHandheldDeviceInputs";

type Dimension = AutoMovieArchetypeDevice.Dimension;

/** What every device measures. */
const CASE = ["width", "height", "thickness", "mass"] as const;

/** A maker's device whole with its measured mass, or one of the author's own. */
export function drawHandheldDevice(
  kind: AutoMovieArchetypeDevice.Kind,
  params: IHandheldDeviceInputs,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const option = (
    of: AutoMovieArchetypeDevice.Kind,
  ): IAutoMovieModelOption<Dimension> => ({
    choices: {
      sizes: specimenChoice<Dimension>(
        params.sizes,
        {},
        HANDHELD_DEVICE_UNITS,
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
        {
          choices: {
            model: {
              value: params.model,
              options: Object.fromEntries(
                Object.entries<AutoMovieArchetypeDevice.Figures>(
                  HANDHELD_DEVICE_MODELS[of],
                ).map(([model, figures]) => [model, { figures }]),
              ),
            },
          },
          fixes: of === "camera" ? [...CASE, "depth"] : CASE,
        },
      ),
    },
  });
  const { width, height, thickness, depth, mass } = params;
  return {
    family: "device",
    units: HANDHELD_DEVICE_UNITS,
    seed,
    fixed: { width, height, thickness, depth, mass },
    choices: {
      kind: {
        value: kind,
        options: {
          phone: option("phone"),
          camera: option("camera"),
          remote: option("remote"),
          tablet: option("tablet"),
          walkieTalkie: option("walkieTalkie"),
        },
      },
    },
  };
}
