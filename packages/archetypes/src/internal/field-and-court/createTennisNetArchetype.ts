import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeTennisNet } from "../../sport/AutoMovieArchetypeTennisNet";
import { buildTennisCourtNet } from "./buildTennisCourtNet";
import { drawGoalBuild } from "./drawGoalBuild";

/** A tennis net with centre strap, sagging cord and post grips. */
export function createTennisNetArchetype(
  params: AutoMovieArchetypeTennisNet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeTennisNet.Affordance,
  AutoMovieArchetypeTennisNet.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof drawGoalBuild<AutoMovieArchetypeTennisNet.Affordance>
  > = drawGoalBuild("tennisNet", params, seed);
  buildTennisCourtNet(builder, d);
  return builder.build(d.mass!);
}
