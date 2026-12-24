import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeInsect } from "../../models/animals/wildlife/AutoMovieArchetypeInsect";
import { declareInsect } from "./declareInsect";

/** Declare the standing insect with its wings spread at mid-stroke. */
export function createInsect(
  params: AutoMovieArchetypeInsect.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeInsect.Affordance,
  AutoMovieArchetypeInsect.Dimension
> {
  return declareInsect(params, seed);
}
