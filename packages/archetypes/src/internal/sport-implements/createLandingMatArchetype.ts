import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { LANDING_MAT_BANDS } from "./LANDING_MAT_BANDS";
import { LANDING_MAT_LAYOUTS } from "./LANDING_MAT_LAYOUTS";
import { LANDING_MAT_UNITS } from "./LANDING_MAT_UNITS";
import { declareLandingMat } from "./declareLandingMat";

/** Draw and compile a landing mat. */
export function createLandingMatArchetype(
  params: AutoMovieArchetypeLandingMat.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeLandingMat.Affordance,
  AutoMovieArchetypeLandingMat.Dimension
> {
  const layouts = LANDING_MAT_LAYOUTS.poleVault!;
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeLandingMat.Dimension,
    {
      kind: AutoMovieArchetypeLandingMat.Kind;
      layout?: AutoMovieArchetypeLandingMat.Layout;
    }
  >({
    family: "landingMat",
    units: LANDING_MAT_UNITS,
    seed,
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
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareLandingMat(dimensions.value, params.id),
  );
}
