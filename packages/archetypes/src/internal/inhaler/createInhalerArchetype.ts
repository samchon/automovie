import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInhaler } from "../../models/props/equipment/AutoMovieArchetypeInhaler";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { INHALER_BUILD } from "./INHALER_BUILD";
import { INHALER_REFERENCE } from "./INHALER_REFERENCE";
import { INHALER_UNITS } from "./INHALER_UNITS";
import { declareInhaler } from "./declareInhaler";

/** Declare a metered-dose inhaler. */
export function createInhalerArchetype(
  params: AutoMovieArchetypeInhaler.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeInhaler.Affordance, Dimension> {
  const build = { ...INHALER_BUILD, ...params.build };
  return declareInhaler(
    withReference<Dimension>(
      {
        family: "inhaler",
        units: INHALER_UNITS,
        seed,
        fixed: params,
        limits: authoredLimits<Dimension>(INHALER_UNITS, {
          mass: "Weigh the inhaler with its canister.",
        }),
        constraints: [
          {
            terms: { reach: 1, width: -(1 + build.canister) / 2 },
            minimum: 0,
            reason: "The mouthpiece begins at the canister's side.",
          },
          {
            terms: { height: 1 - build.sleeve, travel: -1 },
            minimum: 0,
            reason: "The pressed canister still stands out of the sleeve.",
          },
        ],
      },
      INHALER_REFERENCE,
    ),
    params,
    build,
  );
}

type Dimension = AutoMovieArchetypeInhaler.Dimension;
