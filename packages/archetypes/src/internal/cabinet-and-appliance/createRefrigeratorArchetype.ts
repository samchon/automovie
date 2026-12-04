import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

import { APPLIANCE_BANDS } from "../../architecture/constants/APPLIANCE_BANDS";

import { refrigerator } from "./ApplianceConstruction";

import { installed, appliance } from "../mounted-fixtures/FixtureDraw";

import { AutoMovieArchetypeRefrigerator } from "../../architecture/AutoMovieArchetypeRefrigerator";

/**
 * A wall-backed fridge-freezer with right-hinged doors, attached handles and
 * four shelf landing surfaces.
 */
export function createRefrigeratorArchetype(
  params: AutoMovieArchetypeRefrigerator.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeRefrigerator.Affordance,
  AutoMovieArchetypeRefrigerator.Dimension
> {
  return installed<
    AutoMovieArchetypeRefrigerator.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >(
    "appliance",
    "fridge-freezer",
    appliance,
    APPLIANCE_BANDS.refrigerator,
    APPLIANCE_BANDS,
    params,
    seed,
    refrigerator,
  );
}
