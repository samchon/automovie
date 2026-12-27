import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFieldGoal } from "../../models/sport/field/AutoMovieArchetypeFieldGoal";
import { dressModel } from "../detail-forms/dressModel";
import { COURT_DRESSES } from "./COURT_DRESSES";

/** A goal with the posts and the crossbar of its own section, square bar or round pipe. */
export function detailFieldGoal(
  model: IAutoMovieModelDeclaration<AutoMovieArchetypeFieldGoal.Affordance, AutoMovieArchetypeFieldGoal.Dimension>,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): typeof model {
  if (detail !== "high") return model;
  const square = model.parts.some(
    ({ id, shape }) => id === "crossbar" && shape.type === "box",
  );
  return dressModel(
    model,
    detail,
    square ? COURT_DRESSES.squareGoal : COURT_DRESSES.roundGoal,
  );
}
