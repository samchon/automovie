import "@automovie/engine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";

import type { IGoalBuildDrawResult } from "./IGoalBuildDrawResult";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { GOAL_BUILD_NETS } from "./GOAL_BUILD_NETS";
import { GOAL_BUILD_BANDS } from "./GOAL_BUILD_BANDS";
import { GOAL_BUILD_NAMES } from "./GOAL_BUILD_NAMES";

/**
 * Draw the supplied profile with its original goal seed and prepare a
 * builder.
 */
export function drawGoalBuild<Id extends AutoMovieArchetypeGoal.Affordance>(
  kind: AutoMovieArchetypeGoal.Kind,
  params: Readonly<Omit<AutoMovieArchetypeGoal.IParams, "kind">>,
  seed: number | undefined,
): IGoalBuildDrawResult<Id> {
  const drawGoalBuild: AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension> =
    new AutoMovieArchetypeDrawSession("goal", GOAL_BUILD_UNITS, seed, params);
  const net: AutoMovieArchetypeDrawSession.IModel<
    AutoMovieArchetypeGoal.Net,
    AutoMovieArchetypeGoal.Dimension
  > = drawGoalBuild.model("net", params.net, GOAL_BUILD_NETS[kind]);
  const d: Partial<Record<AutoMovieArchetypeGoal.Dimension, number>> = {
    ...drawGoalBuild.dimensions(GOAL_BUILD_BANDS[kind], GOAL_BUILD_BANDS),
    ...net.figures,
  };
  const builder: AutoMovieArchetypeBuilder<
    Id,
    AutoMovieArchetypeGoal.Dimension
  > = new AutoMovieArchetypeBuilder({
    material: "composite",
    acoustic: "metal",
    id: params.id,
    name:
      net.name === undefined ? GOAL_BUILD_NAMES[kind] : `${net.name}'s ${GOAL_BUILD_NAMES[kind]}`,
    draw: drawGoalBuild,
  });
  return { builder, d };
}
