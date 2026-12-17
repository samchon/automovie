import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeVolleyballNet } from "../../sport/court/AutoMovieArchetypeVolleyballNet";
import type { AutoMovieArchetypeGoal } from "../../sport/field/AutoMovieArchetypeGoal";
import { GOAL_BANDS } from "../sport-implements/GOAL_BANDS";
import { GOAL_BUILD_NETS } from "./GOAL_BUILD_NETS";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { declareVolleyballNet } from "./declareVolleyballNet";

/** Draw and compile a volleyball net. */
export function createVolleyballNetArchetype(
  params: AutoMovieArchetypeVolleyballNet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeVolleyballNet.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeGoal.Dimension,
    { net: AutoMovieArchetypeGoal.IKindNets["volleyballNet"] }
  >({
    family: "goal",
    units: GOAL_BUILD_UNITS,
    seed,
    fixed: {
      width: params.width,
      board: params.board,
      offset: params.offset,
      post: params.post,
      mass: params.mass,
    },
    bands: GOAL_BANDS.volleyballNet,
    choices: {
      net: {
        value: params.net,
        options: {
          men: { figures: GOAL_BUILD_NETS.volleyballNet?.men },
          women: { figures: GOAL_BUILD_NETS.volleyballNet?.women },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareVolleyballNet(dimensions.value, params.id),
  );
}
