import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeClimbingHold } from "../../models/architecture/structure/AutoMovieArchetypeClimbingHold";
import { CLIMBING_HOLD_UNITS } from "./CLIMBING_HOLD_UNITS";
import { declareClimbingHold } from "./declareClimbingHold";

type Dimension = AutoMovieArchetypeClimbingHold.Dimension;

const positiveLimit = (
  unit: "m" | "kg",
  source: string,
): IAutoMovieModelLimit<Dimension> => ({
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit,
  source,
});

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
  return declareClimbingHold(params.location, params.id, {
    family: "climbingHold",
    units: CLIMBING_HOLD_UNITS,
    seed,
    fixed,
    limits: {
      width: positiveLimit("m", "Author-supplied climbing hold width"),
      rise: positiveLimit("m", "Author-supplied climbing hold rise"),
      depth: positiveLimit("m", "Author-supplied climbing hold depth"),
      mass: positiveLimit("kg", "Author-supplied climbing hold mass"),
    },
  });
}
