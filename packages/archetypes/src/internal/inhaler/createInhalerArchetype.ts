import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInhaler } from "../../models/props/equipment/AutoMovieArchetypeInhaler";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { withReference } from "../authored-measures/withReference";
import { INHALER_BUILD } from "./INHALER_BUILD";
import { INHALER_REFERENCE } from "./INHALER_REFERENCE";
import { INHALER_UNITS } from "./INHALER_UNITS";
import { declareInhaler } from "./declareInhaler";
import { inhalerFits } from "./inhalerFits";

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
        constraints: inhalerFits(build),
      },
      INHALER_REFERENCE,
    ),
    params,
    build,
  );
}

type Dimension = AutoMovieArchetypeInhaler.Dimension;
