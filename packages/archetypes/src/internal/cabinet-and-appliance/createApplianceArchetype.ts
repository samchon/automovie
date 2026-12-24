import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeAppliance } from "../../models/architecture/interior/AutoMovieArchetypeAppliance";
import { createMicrowaveArchetype } from "./createMicrowaveArchetype";
import { createRangeArchetype } from "./createRangeArchetype";
import { createRefrigeratorArchetype } from "./createRefrigeratorArchetype";
import { createWashingMachineArchetype } from "./createWashingMachineArchetype";

/** A saved refrigerator, cooker, microwave or washing machine. */
export function createApplianceArchetype(
  params: AutoMovieArchetypeAppliance.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeAppliance.Affordance,
  AutoMovieArchetypeAppliance.Dimension
> {
  switch (params.kind) {
    case "refrigerator":
      return createRefrigeratorArchetype(params, seed);
    case "cooker":
      return createRangeArchetype(params, seed);
    case "microwave":
      return createMicrowaveArchetype(params, seed);
    case "washingMachine":
      return createWashingMachineArchetype(params, seed);
  }
}
