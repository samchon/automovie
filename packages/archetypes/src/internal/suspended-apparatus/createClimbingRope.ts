import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { CLIMBING_ROPE_UNITS } from "./CLIMBING_ROPE_UNITS";
import { declareClimbingRope } from "./declareClimbingRope";

/** Declare a climbing rope. */
export function createClimbingRope(
  params: AutoMovieArchetypeClimbingRope.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingRope.Affordance,
  AutoMovieArchetypeClimbingRope.Dimension
> {
  const { anchor, length, diameter, mass } = params;
  return declareClimbingRope(
    {
      family: "climbingRope",
      units: CLIMBING_ROPE_UNITS,
      seed,
      fixed: { anchor, length, diameter, mass },
      limits: authoredLimits(CLIMBING_ROPE_UNITS, {
        anchor: "Measured anchor of the installed apparatus.",
        length: "Measured length of the installed apparatus.",
        diameter: "Measured diameter of the installed apparatus.",
        mass: "Measured mass of the installed apparatus.",
      }),
    },
    params,
  );
}
