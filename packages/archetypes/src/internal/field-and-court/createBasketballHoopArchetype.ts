import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeBasketballHoop } from "../../sport/AutoMovieArchetypeBasketballHoop";
import { buildBasketballHoop } from "./buildBasketballHoop";
import { drawGoalBuild } from "./drawGoalBuild";

/** A basketball hoop with a rim bar and backboard surface. */
export function createBasketballHoopArchetype(
  params: AutoMovieArchetypeBasketballHoop.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeBasketballHoop.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof drawGoalBuild<AutoMovieArchetypeBasketballHoop.Affordance>
  > = drawGoalBuild("basketballHoop", params, seed);
  buildBasketballHoop(builder, d);
  return builder.build(d.mass!);
}
