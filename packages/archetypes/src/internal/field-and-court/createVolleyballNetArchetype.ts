import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { declareVolleyballNet } from "./declareVolleyballNet";
import { drawGoal } from "./drawGoal";

/** Declare a volleyball net. */
export function createVolleyballNetArchetype(
  params: AutoMovieArchetypeVolleyballNet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVolleyballNet.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  // The competition is a choice, not a dimension.
  const {
    net, sizes, build: _build, netDensity: _density, postDiameter: _post, meshDepth: _mesh,
    antennaRadius: _antenna, ...fixed
  } = params;
  return declareVolleyballNet(drawGoal(
      "volleyballNet",
      fixed,
      seed,
      sizes,
      net,
    ), params);
}
