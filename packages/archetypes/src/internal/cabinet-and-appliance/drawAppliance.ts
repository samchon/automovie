import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { APPLIANCE_BANDS } from "./APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "./APPLIANCE_UNITS";
import { WASHER_OPENINGS } from "./WASHER_OPENINGS";

/** The dimensions of a kitchen or laundry appliance. */
export function drawAppliance(
  kind: AutoMovieArchetypeAppliance.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeAppliance.Dimension, number>>
  >,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeAppliance.Dimension> {
  return {
    family: "appliance",
    units: APPLIANCE_UNITS,
    seed,
    ...(kind === "washingMachine"
      ? {
          fixed: {
            ...params,
            drumRadius: WASHER_OPENINGS.drum.radius,
            drumVolume: WASHER_OPENINGS.drum.volume,
            drumHalfSide: 180 / WASHER_OPENINGS.drum.sides,
            lipRadius: WASHER_OPENINGS.lip.radius,
            lipHalfSide: 180 / WASHER_OPENINGS.lip.sides,
          },
          laws: {
            drumArea: {
              type: "polygon-area",
              radius: "drumRadius",
              sides: WASHER_OPENINGS.drum.sides,
            },
            drumDepth: {
              operator: "/",
              left: { dimension: "drumVolume" },
              right: { dimension: "drumArea" },
            },
            drumFlat: { type: "projection", length: "drumRadius", angle: "drumHalfSide" },
            lipFlat: { type: "projection", length: "lipRadius", angle: "lipHalfSide" },
          },
        }
      : { fixed: params }),
    choices: {
      kind: {
        value: kind,
        options: {
          refrigerator: { bands: APPLIANCE_BANDS.refrigerator },
          cooker: { bands: APPLIANCE_BANDS.cooker },
          microwave: { bands: APPLIANCE_BANDS.microwave },
          washingMachine: { bands: APPLIANCE_BANDS.washingMachine },
        },
      },
    },
  };
}
