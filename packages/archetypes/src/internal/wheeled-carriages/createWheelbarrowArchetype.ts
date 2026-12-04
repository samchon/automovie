import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { buildCartConstruction } from "./buildCartConstruction";

import { buildCartWheelbarrow } from "./buildCartWheelbarrow";

import { AutoMovieArchetypeWheelbarrow } from "../../vehicles/AutoMovieArchetypeWheelbarrow";

export function createWheelbarrowArchetype(
  params: AutoMovieArchetypeWheelbarrow.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWheelbarrow.Affordance,
  AutoMovieArchetypeWheelbarrow.Dimension
> {
  return buildCartConstruction(
    "wheelbarrow",
    params,
    seed,
    buildCartWheelbarrow,
  );
}
