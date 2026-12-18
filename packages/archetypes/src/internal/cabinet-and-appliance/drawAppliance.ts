import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { APPLIANCE_BANDS } from "./APPLIANCE_BANDS";
import { APPLIANCE_UNITS } from "./APPLIANCE_UNITS";

/** The dimensions of a kitchen or laundry appliance. */
export function drawAppliance(
  kind: AutoMovieArchetypeAppliance.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeAppliance.Dimension, number>>
  >,
  seed: number | undefined,
): IAutoMovieModelDraw<
  AutoMovieArchetypeAppliance.Dimension,
  { kind: AutoMovieArchetypeAppliance.Kind }
> {
  return {
    family: "appliance",
    units: APPLIANCE_UNITS,
    seed,
    fixed: params,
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
