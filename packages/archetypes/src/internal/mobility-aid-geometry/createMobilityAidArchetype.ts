import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeMobilityAid } from "../../models/props/equipment/AutoMovieArchetypeMobilityAid";
import { refuseArchetypeVariant } from "../seeded-parameters/refuseArchetypeVariant";
import { MOBILITY_AID_BANDS } from "./MOBILITY_AID_BANDS";
import { createCaneArchetype } from "./createCaneArchetype";
import { createInfusionStandArchetype } from "./createInfusionStandArchetype";
import { createWalkerArchetype } from "./createWalkerArchetype";

/** Build the mobility aid selected by a saved recipe. */
export function createMobilityAidArchetype(
  params: AutoMovieArchetypeMobilityAid.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMobilityAid.Affordance,
  AutoMovieArchetypeMobilityAid.Dimension
> {
  if (!Object.hasOwn(MOBILITY_AID_BANDS, params.kind))
    return refuseArchetypeVariant("mobilityAid", "kind", params.kind, MOBILITY_AID_BANDS);
  if (params.kind === "cane") return createCaneArchetype(params, seed);
  if (params.kind === "walker") return createWalkerArchetype(params, seed);
  return createInfusionStandArchetype(params, seed);
}
