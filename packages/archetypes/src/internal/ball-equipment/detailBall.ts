import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { dressModel } from "../detail-forms/dressModel";
import { BALL_DRESSES } from "./BALL_DRESSES";

/** A ball with the panels, seams or channels of its kind. One without any is the same in both details. */
export function detailBall<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  kind: keyof typeof BALL_DRESSES | undefined,
  detail: AutoMovieArchetypeDetail.TMode | undefined,
): IAutoMovieModelDeclaration<Id, D> {
  const rows = kind && BALL_DRESSES[kind];
  return rows ? dressModel(model, detail, rows) : model;
}
