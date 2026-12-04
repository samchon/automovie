import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

import { APPLIANCE_BANDS } from "../../architecture/constants/APPLIANCE_BANDS";

import { microwave } from "./ApplianceConstruction";

import { installed, appliance } from "../mounted-fixtures/FixtureDraw";

import { AutoMovieArchetypeMicrowave } from "../../architecture/AutoMovieArchetypeMicrowave";

/**
 * A countertop microwave with a cavity floor, a top support and a left-hinged
 * door.
 */
export function createMicrowaveArchetype(
  params: AutoMovieArchetypeMicrowave.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeMicrowave.Affordance,
  AutoMovieArchetypeMicrowave.Dimension
> {
  return installed<
    AutoMovieArchetypeMicrowave.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >(
    "appliance",
    "microwave",
    appliance,
    APPLIANCE_BANDS.microwave,
    APPLIANCE_BANDS,
    params,
    seed,
    microwave,
  );
}
