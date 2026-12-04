import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import { draw } from "./GoalBuild";

import { buildBasketballHoop } from "./buildBasketballHoop";

import { AutoMovieArchetypeBasketballHoop } from "../../sport/AutoMovieArchetypeBasketballHoop";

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
    typeof draw<AutoMovieArchetypeBasketballHoop.Affordance>
  > = draw("basketballHoop", params, seed);
  buildBasketballHoop(builder, d);
  return builder.build(d.mass!);
}
