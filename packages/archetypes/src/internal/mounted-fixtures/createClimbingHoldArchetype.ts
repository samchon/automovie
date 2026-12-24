import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { CLIMBING_HOLD_COLOR } from "./CLIMBING_HOLD_COLOR";
import { CLIMBING_HOLD_UNITS } from "./CLIMBING_HOLD_UNITS";
import { declareClimbingHold } from "./declareClimbingHold";

/** Declare a wall-mounted climbing ledge. */
export function createClimbingHoldArchetype(
  params: AutoMovieArchetypeClimbingHold.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeClimbingHold.Affordance,
  Dimension
> {
  const fixed: Partial<Record<Dimension, number>> = {};
  if (params.width !== undefined) fixed.width = params.width;
  if (params.rise !== undefined) fixed.rise = params.rise;
  if (params.depth !== undefined) fixed.depth = params.depth;
  if (params.mass !== undefined) fixed.mass = params.mass;
  return declareClimbingHold(
    params.location,
    params.id,
    {
      family: "climbingHold",
      units: CLIMBING_HOLD_UNITS,
      seed,
      fixed,
      limits: {
        width: authoredLimit("m", "Author-supplied climbing hold width"),
        rise: authoredLimit("m", "Author-supplied climbing hold rise"),
        depth: authoredLimit("m", "Author-supplied climbing hold depth"),
        mass: authoredLimit("kg", "Author-supplied climbing hold mass"),
      },
    },
    params.color ?? CLIMBING_HOLD_COLOR,
  );
}

type Dimension = AutoMovieArchetypeClimbingHold.Dimension;
