import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

import { APPLIANCE_BANDS } from "../../architecture/constants/APPLIANCE_BANDS";

import { cooker } from "./ApplianceConstruction";

import { installed, appliance } from "../mounted-fixtures/FixtureDraw";

import { AutoMovieArchetypeRange } from "../../architecture/AutoMovieArchetypeRange";

/** A freestanding range with a cooktop and four pan landing surfaces. */
export function createRangeArchetype(
  params: AutoMovieArchetypeRange.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRange.Affordance,
  AutoMovieArchetypeRange.Dimension
> {
  return installed<
    AutoMovieArchetypeRange.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >(
    "appliance",
    "cooker",
    appliance,
    APPLIANCE_BANDS.cooker,
    APPLIANCE_BANDS,
    params,
    seed,
    cooker,
  );
}
