import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeBasketballHoop } from "../../models/sport/court/AutoMovieArchetypeBasketballHoop";
import { AutoMovieArchetypeTennisNet } from "../../models/sport/court/AutoMovieArchetypeTennisNet";
import { AutoMovieArchetypeVolleyballNet } from "../../models/sport/court/AutoMovieArchetypeVolleyballNet";
import { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { AutoMovieArchetypeGoal } from "../../models/sport/field/AutoMovieArchetypeGoal";

/** Reads a saved goal recipe using its canonical producer. */
export function createGoalArchetype(
  params: AutoMovieArchetypeGoal.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGoal.Affordance,
  AutoMovieArchetypeGoal.Dimension
> {
  const { kind } = params;
  switch (kind) {
    case "footballGoal":
    case "fieldHockeyGoal":
    case "iceHockeyGoal":
    case "lacrosseGoal":
    case "handballGoal":
      return AutoMovieArchetypeFieldGoal.create({ ...params, kind }, seed);
    case "basketballHoop":
      return AutoMovieArchetypeBasketballHoop.create(params, seed);
    case "volleyballNet":
      return AutoMovieArchetypeVolleyballNet.create(params, seed);
    case "tennisNet":
      return AutoMovieArchetypeTennisNet.create(params, seed);
  }
}
