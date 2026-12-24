import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { createCaneArchetype } from "./createCaneArchetype";
import { createInfusionStandArchetype } from "./createInfusionStandArchetype";
import { createWalkerArchetype } from "./createWalkerArchetype";

/** Build the mobility aid selected by a saved recipe. */
export function createMobilityAidArchetype(
  params: AutoMovieArchetypeMobilityAid.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMobilityAid.Affordance,
  AutoMovieArchetypeMobilityAid.Dimension
> {
  if (params.kind === "cane") return createCaneArchetype(params, seed);
  if (params.kind === "walker") return createWalkerArchetype(params, seed);
  return createInfusionStandArchetype(params, seed);
}
