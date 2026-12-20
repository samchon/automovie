import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { declareSquashCourt } from "./declareSquashCourt";

/** Compile a singles squash court at the World Squash Federation's dimensions. */
export function createSquashCourtArchetype(
  params: AutoMovieArchetypeSquashCourt.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSquashCourt.Affordance,
  never
> {
  return declareSquashCourt({
    family: "squashCourt",
    units: {},
    seed,
  }, params);
}
