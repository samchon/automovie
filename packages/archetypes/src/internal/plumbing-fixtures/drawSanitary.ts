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
): IAutoMovieModelDraw<
  AutoMovieArchetypeSanitary.Dimension,
  { kind: AutoMovieArchetypeSanitary.Kind }
> {
  return {
    family: "sanitary",
    units: SANITARY_UNITS,
    seed,
    fixed: params,
    choices: {
      kind: {
        value: kind,
        options: {
          washbasin: { bands: SANITARY_BANDS.washbasin },
          toilet: { bands: SANITARY_BANDS.toilet },
          bathtub: { bands: SANITARY_BANDS.bathtub },
          shower: { bands: SANITARY_BANDS.shower },
        },
      },
    },
  };
}
