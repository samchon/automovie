import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { declareVolleyballNet } from "./declareVolleyballNet";
import { drawGoal } from "./drawGoal";

/** Draw and compile a volleyball net. */
export function createVolleyballNetArchetype(
  params: AutoMovieArchetypeVolleyballNet.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeVolleyballNet.Dimension
> {
  // The competition is a choice, not a dimension.
  const { id, net, ...fixed } = params;
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawGoal<{ net: AutoMovieArchetypeGoal.IKindNets["volleyballNet"] }>(
      "volleyballNet",
      fixed,
      seed,
      net,
    ),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareVolleyballNet(dimensions.value, id),
  );
}
