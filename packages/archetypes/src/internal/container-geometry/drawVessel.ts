import type {
  IAutoMovieModelDraw,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeVessel } from "../../models/props/container/AutoMovieArchetypeVessel";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { VESSEL_BANDS } from "./VESSEL_BANDS";
import { VESSEL_MODELS } from "./VESSEL_MODELS";
import { VESSEL_UNITS } from "./VESSEL_UNITS";

type Dimension = AutoMovieArchetypeVessel.Dimension;

/**
 * The dimensions of the vessel family. A bowl or an ashtray is one of the read
 * models whole; cooking pots and vases require explicit author measurements
 * where no published band exists.
 */
export function drawVessel(
  kind: AutoMovieArchetypeVessel.Kind,
  params: Omit<AutoMovieArchetypeVessel.IParams, "kind">,
  seed: number | undefined,
): IAutoMovieModelDraw<Dimension> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.diameter !== undefined) fixed.diameter = params.diameter;
  if (params.height !== undefined) fixed.height = params.height;
  if (params.mass !== undefined) fixed.mass = params.mass;
  const dish = (of: "bowl" | "ashtray"): IAutoMovieModelOption<Dimension> => ({
    choices: {
      model: {
        value: params.model,
        options: Object.fromEntries(
          Object.entries(VESSEL_MODELS[of] ?? {}).map(([model, figures]) => [
            model,
            { figures },
          ]),
        ),
      },
    },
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
            bands: VESSEL_BANDS.saucepan,
            limits: {
              mass: authoredLimit("kg", "Author-supplied saucepan mass"),
            },
          },
          stockpot: {
            bands: VESSEL_BANDS.stockpot,
            limits: {
              mass: authoredLimit("kg", "Author-supplied stockpot mass"),
            },
          },
          vase: {
            bands: VESSEL_BANDS.vase,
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
