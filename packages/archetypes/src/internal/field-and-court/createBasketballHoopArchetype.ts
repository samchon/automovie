import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import type { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";
import { declareBasketballHoop } from "./declareBasketballHoop";
import { drawGoal } from "./drawGoal";

/** Declare a basketball hoop. */
export function createBasketballHoopArchetype(
  params: AutoMovieArchetypeBasketballHoop.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBasketballHoop.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const { hold: _hold, basket: _basket, mesh: _mesh, pole: _pole, drop: _drop, sizes, ...fixed } = params;
  return declareBasketballHoop(
    drawGoal("basketballHoop", fixed, seed, sizes),
    params,
  );
}
