import { createMicrowaveArchetype } from "../cabinet-and-appliance/createMicrowaveArchetype";
import { createRangeArchetype } from "../cabinet-and-appliance/createRangeArchetype";
import { createRefrigeratorArchetype } from "../cabinet-and-appliance/createRefrigeratorArchetype";
import { createWashingMachineArchetype } from "../cabinet-and-appliance/createWashingMachineArchetype";

/** Each appliance kind's fixed producer, which a saved recipe dispatches to. */
export const APPLIANCE_PRODUCERS: {
  readonly refrigerator: typeof createRefrigeratorArchetype;
  readonly cooker: typeof createRangeArchetype;
  readonly microwave: typeof createMicrowaveArchetype;
  readonly washingMachine: typeof createWashingMachineArchetype;
} = {
  refrigerator: createRefrigeratorArchetype,
  cooker: createRangeArchetype,
  microwave: createMicrowaveArchetype,
  washingMachine: createWashingMachineArchetype,
};
