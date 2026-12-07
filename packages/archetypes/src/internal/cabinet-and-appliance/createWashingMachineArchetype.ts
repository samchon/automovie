import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

import { APPLIANCE_BANDS } from "./APPLIANCE_BANDS";

import { washingMachineApplianceConstruction } from "./washingMachineApplianceConstruction";

import { installedFixtureDraw } from "../mounted-fixtures/installedFixtureDraw";
import { fixtureDrawAppliance } from "../mounted-fixtures/fixtureDrawAppliance";

import type { AutoMovieArchetypeWashingMachine } from "../../architecture/AutoMovieArchetypeWashingMachine";

/**
 * A front-loading washing machine with a hinged round door, a physically hollow
 * drum and a worktop.
 */
export function createWashingMachineArchetype(
  params: AutoMovieArchetypeWashingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWashingMachine.Affordance,
  AutoMovieArchetypeWashingMachine.Dimension
> {
  return installedFixtureDraw<
    AutoMovieArchetypeWashingMachine.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >(
    "appliance",
    "washing machine",
    fixtureDrawAppliance,
    APPLIANCE_BANDS.washingMachine,
    APPLIANCE_BANDS,
    params,
    seed,
    washingMachineApplianceConstruction,
  );
}
