import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { requireStockArchetype } from "../seeded-parameters/requireStockArchetype";
import { AutoMovieArchetypeBasketballHoop } from "../../sport/AutoMovieArchetypeBasketballHoop";
import { buildBasketballHoop } from "./buildBasketballHoop";
import { drawGoalBuild } from "./drawGoalBuild";

/** A basketball hoop with a rim bar and backboard surface. */
export function createBasketballHoopArchetype(
  params: AutoMovieArchetypeBasketballHoop.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeBasketballHoop.Dimension
> {
  const admitted = drawGoalBuild<AutoMovieArchetypeBasketballHoop.Affordance>("basketballHoop", params, seed);
  if (!admitted.success) return { ...admitted, value: null };
  const { builder, d } = requireStockArchetype(admitted);
  buildBasketballHoop(builder, d);
  return { success: true, value: builder.build(d.mass!) };
}
