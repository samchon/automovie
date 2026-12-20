import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { declarePadelCourt } from "./declarePadelCourt";

/** Compile a padel court at the International Padel Federation's dimensions. */
export function createPadelCourtArchetype(
  params: AutoMovieArchetypePadelCourt.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePadelCourt.Affordance,
  never
> {
  return declarePadelCourt({
    family: "padelCourt",
    units: {},
    seed,
  }, params);
}
