import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { buildRectangularGoal } from "./buildRectangularGoal";
import { drawGoalBuild } from "./drawGoalBuild";
import { AutoMovieArchetypeFieldGoal } from "../../sport/AutoMovieArchetypeFieldGoal";

/** A rectangular field, court or ice goal with a scoring opening. */
export function createFieldGoalArchetype(
  params: AutoMovieArchetypeFieldGoal.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeFieldGoal.Affordance,
  AutoMovieArchetypeFieldGoal.Dimension
> {
  const kind: AutoMovieArchetypeFieldGoal.Kind =
    params.kind === undefined ? "footballGoal" : params.kind;

  const {
    builder,
    d,
  }: ReturnType<
    typeof drawGoalBuild<AutoMovieArchetypeFieldGoal.Affordance>
  > = drawGoalBuild(kind, params, seed);
  buildRectangularGoal(
    builder,
    d,
    kind === "iceHockeyGoal" || kind === "lacrosseGoal",
  );
  return builder.build(d.mass!);
}
