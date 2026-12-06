import { createAtmArchetype } from "../cabinet-and-appliance/createAtmArchetype";
import { createPayStationArchetype } from "../cabinet-and-appliance/createPayStationArchetype";
import { createVendingMachineArchetype } from "../cabinet-and-appliance/createVendingMachineArchetype";

/** Each machine kind's fixed producer, which a saved recipe dispatches to. */
export const MACHINE_PRODUCERS: {
  readonly vendingMachine: typeof createVendingMachineArchetype;
  readonly payStation: typeof createPayStationArchetype;
  readonly atm: typeof createAtmArchetype;
} = {
  vendingMachine: createVendingMachineArchetype,
  payStation: createPayStationArchetype,
  atm: createAtmArchetype,
};
