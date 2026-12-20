import type { IAutoMovieModelDraw } from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { SANITARY_BANDS } from "./SANITARY_BANDS";
import { SANITARY_UNITS } from "./SANITARY_UNITS";

/** The dimensions of a bathroom fixture. */
export function drawSanitary(
  kind: AutoMovieArchetypeSanitary.Kind,
  params: Readonly<
    Partial<Record<AutoMovieArchetypeSanitary.Dimension, number>>
  >,
  seed: number | undefined,
): IAutoMovieModelDraw<AutoMovieArchetypeSanitary.Dimension> {
  const mass = { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Installed fixture mass" } as const;
  return {
    family: "sanitary",
    units: SANITARY_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          washbasin: { bands: SANITARY_BANDS.washbasin, limits: { mass } },
          toilet: {
            bands: SANITARY_BANDS.toilet,
            limits: { mass, width: { unit: "m", minimum: 0, maximum: null, open: "minimum", required: true, source: "Measured seat width" } },
          },
          bathtub: {
            bands: SANITARY_BANDS.bathtub,
            limits: { wellDepth: { unit: "m", minimum: "waterDepth", maximum: "rim", open: "both", required: true, source: "Overflow below the rim and a well floor above the slab" } },
          },
          shower: {
            bands: SANITARY_BANDS.shower,
            limits: { mass, wallHeight: { unit: "m", minimum: "control", maximum: null, open: "minimum", required: true, source: "Control mounted on the shower wall" } },
          },
        },
      },
    },
  };
}
