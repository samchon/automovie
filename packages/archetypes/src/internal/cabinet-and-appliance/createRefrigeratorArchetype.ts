import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

import { APPLIANCE_BANDS } from "./APPLIANCE_BANDS";

import { refrigeratorApplianceConstruction } from "./refrigeratorApplianceConstruction";

import { installedFixtureDraw } from "../mounted-fixtures/installedFixtureDraw";
import { fixtureDrawAppliance } from "../mounted-fixtures/fixtureDrawAppliance";

import type { AutoMovieArchetypeRefrigerator } from "../../architecture/AutoMovieArchetypeRefrigerator";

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
  return installedFixtureDraw<
    AutoMovieArchetypeRefrigerator.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >(
    "appliance",
    "fridge-freezer",
    fixtureDrawAppliance,
    APPLIANCE_BANDS.refrigerator,
    APPLIANCE_BANDS,
    params,
    seed,
    refrigeratorApplianceConstruction,
  );
}
