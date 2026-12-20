import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type { AutoMovieArchetypeStageWorm } from "../../models/props/equipment/AutoMovieArchetypeStageWorm";
import { declareStageWorm } from "./declareStageWorm";
import { drawLongImplement } from "./drawLongImplement";

/** Declare a field gun's worm. */
export function createStageWormArchetype(
  params: AutoMovieArchetypeStageWorm.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageWorm.Affordance,
  LongImplementDrawDimension
> {
  return declareStageWorm(params, drawLongImplement("worm", params, seed));
}
