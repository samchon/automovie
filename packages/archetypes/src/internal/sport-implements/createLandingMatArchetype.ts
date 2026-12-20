import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { LANDING_MAT_BANDS } from "./LANDING_MAT_BANDS";
import { LANDING_MAT_LAYOUTS } from "./LANDING_MAT_LAYOUTS";
import { LANDING_MAT_UNITS } from "./LANDING_MAT_UNITS";
import { declareLandingMat } from "./declareLandingMat";

/** Declare a landing mat. */
export function createLandingMatArchetype(
  params: AutoMovieArchetypeLandingMat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLandingMat.Affordance,
  AutoMovieArchetypeLandingMat.Dimension
> {
  const layouts = LANDING_MAT_LAYOUTS.poleVault!;
  return declareLandingMat({
    family: "landingMat",
    units: LANDING_MAT_UNITS,
    seed,
    limits: {
      mass: { unit: "kg", minimum: 0, open: "minimum", maximum: null, required: true, source: "Weigh the complete assembly in kilograms." },
    },
    fixed: params,
    choices: {
      kind: {
        value: params.kind,
        options: {
          highJump: { bands: LANDING_MAT_BANDS.highJump },
          poleVault: {
            bands: LANDING_MAT_BANDS.poleVault,
            choices: {
              layout: {
                value: params.layout,
                options: {
                  "without front pads": {
                    figures: layouts["without front pads"],
                  },
                  "with front pads": {
                    figures: layouts["with front pads"],
                  },
                },
              },
            },
          },
        },
      },
    },
  }, params);
}
