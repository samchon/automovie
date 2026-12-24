import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeLandingMat } from "../../models/sport/equipment/AutoMovieArchetypeLandingMat";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { ruleLimit } from "../authored-measures/ruleLimit";
import { withReference } from "../authored-measures/withReference";
import { LANDING_MAT_HIGH_SOURCE } from "../track-apparatus/LANDING_MAT_HIGH_SOURCE";
import { LANDING_MAT_POLE_SOURCE } from "../track-apparatus/LANDING_MAT_POLE_SOURCE";
import { LANDING_MAT_LAYOUTS } from "./LANDING_MAT_LAYOUTS";
import { LANDING_MAT_REFERENCE } from "./LANDING_MAT_REFERENCE";
import { LANDING_MAT_UNITS } from "./LANDING_MAT_UNITS";
import { declareLandingMat } from "./declareLandingMat";

type Dimension = AutoMovieArchetypeLandingMat.Dimension;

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
  const least = high
    ? LANDING_MAT_REFERENCE.highJump
    : {
        ...LANDING_MAT_REFERENCE.poleVault,
        ...LANDING_MAT_LAYOUTS.poleVault[layout],
      };
  const source = high ? LANDING_MAT_HIGH_SOURCE : LANDING_MAT_POLE_SOURCE;
  return declareLandingMat(
    withReference<Dimension>(
      {
        family: "landingMat",
        units: LANDING_MAT_UNITS,
        seed,
        fixed: params,
        limits: {
          ...authoredLimits<Dimension>(LANDING_MAT_UNITS, {
            mass: "Weigh the complete mat.",
          }),
          length: ruleLimit("m", least.length, null, source),
          width: ruleLimit("m", least.width, null, source),
          height: ruleLimit("m", least.height, null, source),
        },
        constraints: padded
          ? [
              {
                terms: { length: 1, padLength: -1 },
                minimum: LANDING_MAT_LAYOUTS.poleVault["without front pads"].length,
                reason: `${source}: 6 m of it behind the box`,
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
      least,
    ),
    params,
    padded,
  );
}
