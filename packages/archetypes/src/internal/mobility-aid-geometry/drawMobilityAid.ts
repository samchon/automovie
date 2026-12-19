import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { CANE_BANDS } from "./CANE_BANDS";
import { INFUSION_STAND_BANDS } from "./INFUSION_STAND_BANDS";
import { MOBILITY_AID_MODELS } from "./MOBILITY_AID_MODELS";
import { MOBILITY_AID_UNITS } from "./MOBILITY_AID_UNITS";
import { WALKER_BANDS } from "./WALKER_BANDS";
import { WALKER_HANDLE_HEIGHTS } from "./WALKER_HANDLE_HEIGHTS";

/**
 * The dimensions of a cane, a walker or an infusion stand. A walker is Drive's
 * adult or junior model whole, its handle height in that model's own range.
 */
export function drawMobilityAid(
  kind: AutoMovieArchetypeMobilityAid.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeMobilityAid.Dimension, number>>
  > & { readonly model?: AutoMovieArchetypeMobilityAid.Model },
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeMobilityAid.Dimension,
  {
    kind: AutoMovieArchetypeMobilityAid.Kind;
    model?: AutoMovieArchetypeMobilityAid.Model;
  }
> {
  return {
    family: "mobilityAid",
    units: MOBILITY_AID_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          cane: { bands: CANE_BANDS },
          walker: {
            bands: WALKER_BANDS,
            choices: {
              model: {
                value: params.model,
                options: {
                  adult: {
                    figures: MOBILITY_AID_MODELS.walker.adult,
                    bands: { height: WALKER_HANDLE_HEIGHTS.adult },
                  },
                  junior: {
                    figures: MOBILITY_AID_MODELS.walker.junior,
                    bands: { height: WALKER_HANDLE_HEIGHTS.junior },
                  },
                },
              },
            },
          },
          infusionStand: { bands: INFUSION_STAND_BANDS },
        },
      },
    },
  };
}
