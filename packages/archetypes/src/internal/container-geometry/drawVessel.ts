import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { specimenChoice } from "../authored-measures/specimenChoice";
import type { IVesselInputs } from "./IVesselInputs";
import { VESSEL_BANDS } from "./VESSEL_BANDS";
import { VESSEL_MODELS } from "./VESSEL_MODELS";
import { VESSEL_UNITS } from "./VESSEL_UNITS";

/**
 * The dimensions of the vessel family. A published bowl or ashtray is one of the
 * read models whole; cooking pots and vases require explicit author measurements
 * where no published band exists. A specimen of any kind states all its own.
 */
export function drawVessel(
  kind: AutoMovieArchetypeVessel.Kind,
  params: IVesselInputs,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.height !== undefined) fixed.height = params.height;
  if (params.mass !== undefined) fixed.mass = params.mass;
  const dish = (of: "bowl" | "ashtray"): IAutoMovieModelOption<Dimension> => ({
    choices: {
      sizes: specimenChoice<Dimension>(
        params.sizes,
        {},
        VESSEL_UNITS,
        undefined,
        {
          choices: {
            model: {
              value: params.model,
              options: Object.fromEntries(
                Object.entries(VESSEL_MODELS[of] ?? {}).map(
                  ([model, figures]) => [model, { figures }],
                ),
              ),
            },
          },
          fixes: ["diameter", "height", "mass"],
        },
      ),
    },
  });
  const banded = (of: "saucepan" | "stockpot" | "vase") => ({
    sizes: specimenChoice<Dimension>(
      params.sizes,
      VESSEL_BANDS[of],
      VESSEL_UNITS,
    ),
  });
  return {
    family: "vessel",
    units: VESSEL_UNITS,
    seed,
    fixed,
    choices: {
      kind: {
        value: kind,
        options: {
          bowl: dish("bowl"),
          ashtray: dish("ashtray"),
          saucepan: {
            choices: banded("saucepan"),
            limits: {
              mass: authoredLimit("kg", "Author-supplied saucepan mass"),
            },
          },
          stockpot: {
            choices: banded("stockpot"),
            limits: {
              mass: authoredLimit("kg", "Author-supplied stockpot mass"),
            },
          },
          vase: {
            choices: banded("vase"),
            limits: {
              diameter: authoredLimit("m", "Author-supplied vase rim diameter"),
              mass: authoredLimit("kg", "Author-supplied vase mass"),
            },
          },
        },
      },
    },
  };
}

type Dimension = AutoMovieArchetypeVessel.Dimension;
