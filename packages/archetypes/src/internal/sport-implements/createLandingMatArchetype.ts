import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { LANDING_MAT_LAYOUTS } from "./LANDING_MAT_LAYOUTS";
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
  const high = params.kind === "highJump";
  const layout = params.layout ?? "without front pads";
  const padded = !high && layout === "with front pads";
  const reference = high
    ? LANDING_MAT_REFERENCE.highJump
    : {
        ...LANDING_MAT_REFERENCE.poleVault,
        ...LANDING_MAT_LAYOUTS.poleVault[layout],
      };
  return declareLandingMat(
    withReference<Dimension>(
      {
        family: "landingMat",
        units: LANDING_MAT_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(LANDING_MAT_UNITS, {
          mass: "Weigh the complete mat.",
        }),
        constraints: padded
          ? [
              {
                terms: { length: 1, padLength: -1 },
                minimum: LEAST,
                reason: "The bed lies behind its pads.",
              },
              {
                terms: { width: 1, boxGap: -1 },
                minimum: 0,
                reason: "The front pads stand on both sides of the box.",
              },
            ]
          : [],
        choices: {
          kind: {
            value: params.kind,
            options: { highJump: {}, poleVault: {} },
          },
        },
      },
      reference,
    ),
    params,
    padded,
  );
}

type Dimension = AutoMovieArchetypeLandingMat.Dimension;

/** The least of a bed that shows behind its pads, metres. */
const LEAST: number = 0.001;
