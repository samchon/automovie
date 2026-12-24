import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { withReference } from "../authored-measures/withReference";
import { LANDING_MAT_PADS } from "./LANDING_MAT_PADS";
import { LANDING_MAT_REFERENCE } from "./LANDING_MAT_REFERENCE";
import { LANDING_MAT_UNITS } from "./LANDING_MAT_UNITS";
import { declareLandingMat } from "./declareLandingMat";

/** Declare a landing mat. */
export function createLandingMatArchetype(
  params: AutoMovieArchetypeLandingMat.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeLandingMat.Affordance,
  Dimension
> {
  const { kind, frontPads = false } = params;
  return declareLandingMat(
    withReference<Dimension>(
      {
        family: "landingMat",
        units: LANDING_MAT_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(LANDING_MAT_UNITS, {
          length: "The bed is as long as a landing needs.",
          width: "The bed is as wide as a landing needs.",
          height: "The bed stands above the floor.",
          mass: "Weigh the complete mat.",
        }),
        constraints: frontPads
          ? [
              {
                terms: { width: 1, boxGap: -1 },
                minimum: 0,
                reason: "The front pads stand on both sides of the box.",
              },
            ]
          : [],
        choices: frontPads
          ? {}
          : {
              parts: foreignSizes<Dimension>(LANDING_MAT_UNITS, [
                "length",
                "width",
                "height",
                "mass",
              ]),
            },
      },
      {
        ...(kind === undefined ? {} : LANDING_MAT_REFERENCE[kind]),
        ...(frontPads ? LANDING_MAT_PADS : {}),
      },
    ),
    params,
  );
}

type Dimension = AutoMovieArchetypeLandingMat.Dimension;
