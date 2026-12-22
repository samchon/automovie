import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { CANE_BANDS } from "./CANE_BANDS";
import { INFUSION_STAND_BANDS } from "./INFUSION_STAND_BANDS";
import { MOBILITY_AID_MODELS } from "./MOBILITY_AID_MODELS";
import { MOBILITY_AID_UNITS } from "./MOBILITY_AID_UNITS";
import { WALKER_BANDS } from "./WALKER_BANDS";
import { WALKER_HANDLE_HEIGHTS } from "./WALKER_HANDLE_HEIGHTS";
import { WALKER_WHEEL } from "./WALKER_WHEEL";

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
): IAutoMovieModelDraw<AutoMovieArchetypeMobilityAid.Dimension> {
  const span = {
    required: true, minimum: 0, maximum: null, open: "minimum", unit: "m",
    source: "Measured span of this device.",
  } as const;
  return {
    family: "mobilityAid",
    units: MOBILITY_AID_UNITS,
    seed,
    fixed: params,
    constraints: kind === "walker" ? [
      { terms: { width: 1, diameter: -2, wheelWidth: -2 }, minimum: 0, reason: "The wheels fit inside the front legs." },
      { terms: { depth: 1, diameter: -1 }, minimum: WALKER_WHEEL, reason:"Rear feet clear the five-inch wheels." },
    ] : [],
    choices: {
      kind: {
        value: kind,
        options: {
          cane: {
            bands: CANE_BANDS,
            limits: {
              mass: { ...span, unit: "kg", source: "Weight of the complete cane." },
              handleDiameter: { ...span, maximum: "height", open: "both" },
              handleLength: { ...span, minimum: "diameter" },
            },
          },
          walker: {
            bands: WALKER_BANDS,
            limits: {
              diameter: { ...span, maximum: WALKER_WHEEL, open: "both", source: "Leg tubing fits above the axle." },
              depth: { ...span, minimum: WALKER_WHEEL, source:"The footprint extends behind the five-inch wheels." },
              wheelWidth: span,
            },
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
