import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeVolleyballNet } from "../../sport/AutoMovieArchetypeVolleyballNet";
import { buildVolleyballCourtNet } from "./buildVolleyballCourtNet";
import { drawGoalBuild } from "./drawGoalBuild";

/** A volleyball net with class-specific height, side antennas and post grips. */
export function createVolleyballNetArchetype(
  params: AutoMovieArchetypeVolleyballNet.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeVolleyballNet.Dimension
> {
  const {
    builder,
    d,
  }: ReturnType<
    typeof drawGoalBuild<AutoMovieArchetypeVolleyballNet.Affordance>
  > = drawGoalBuild("volleyballNet", params, seed);
  buildVolleyballCourtNet(builder, d);
  return builder.build(d.mass!);
}
