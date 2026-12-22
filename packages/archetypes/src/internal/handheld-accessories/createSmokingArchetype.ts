import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSmoking } from "../../models/props/equipment/AutoMovieArchetypeSmoking";
import { SMOKING_PRODUCERS } from "./SMOKING_PRODUCERS";

/** Read a saved smoking prop recipe and call the producer for its kind. */
export function createSmokingArchetype(
  params: AutoMovieArchetypeSmoking.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSmoking.Affordance,
  AutoMovieArchetypeSmoking.Dimension
> {
  return SMOKING_PRODUCERS[params.kind](params, seed);
}
