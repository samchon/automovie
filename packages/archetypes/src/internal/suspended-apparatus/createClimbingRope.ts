import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeClimbingRope } from "../../models/gym/AutoMovieArchetypeClimbingRope";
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
  const { id, location, ...fixed } = params;
  return declareClimbingRope({
    family: "climbingRope",
    units: CLIMBING_ROPE_UNITS,
    seed,
    fixed,
    limits: {
      anchor: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured anchor of the installed apparatus." },
      length: { required: true, minimum: 0, maximum: "anchor", open: "minimum", unit: "m", source: "Measured length of the installed apparatus." },
      diameter: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "m", source: "Measured diameter of the installed apparatus." },
      mass: { required: true, minimum: 0, maximum: null, open: "minimum", unit: "kg", source: "Measured mass of the installed apparatus." },
    },

  }, { id, location });
}
