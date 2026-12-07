import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeWheelbarrow } from "../../vehicles/AutoMovieArchetypeWheelbarrow";
import { buildCartConstruction } from "./buildCartConstruction";
import { buildCartWheelbarrow } from "./buildCartWheelbarrow";

/** Wheelbarrow. */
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
