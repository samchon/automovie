import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";

import { APPLIANCE_BANDS } from "../../architecture/constants/APPLIANCE_BANDS";

import { washingMachine } from "./ApplianceConstruction";

import { installed, appliance } from "../mounted-fixtures/FixtureDraw";

import { AutoMovieArchetypeWashingMachine } from "../../architecture/AutoMovieArchetypeWashingMachine";

export function createWashingMachineArchetype(
  params: AutoMovieArchetypeWashingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeWashingMachine.Affordance,
  AutoMovieArchetypeWashingMachine.Dimension
> {
  return installed<
    AutoMovieArchetypeWashingMachine.Affordance,
    AutoMovieArchetypeAppliance.Dimension
  >(
    "appliance",
    "washing machine",
    appliance,
    APPLIANCE_BANDS.washingMachine,
    APPLIANCE_BANDS,
    params,
    seed,
    washingMachine,
  );
}
