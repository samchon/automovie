import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { createAtmArchetype } from "./createAtmArchetype";
import { createPayStationArchetype } from "./createPayStationArchetype";
import { createVendingMachineArchetype } from "./createVendingMachineArchetype";

/** A saved vending machine, pay station or cash machine. */
export function createMachineArchetype(
  params: AutoMovieArchetypeMachine.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeMachine.Affordance,
  AutoMovieArchetypeMachine.Dimension
> {
  switch (params.kind) {
    case "vendingMachine":
      return createVendingMachineArchetype(params, seed);
    case "payStation":
      return createPayStationArchetype(params, seed);
    case "atm":
    default:
      return createAtmArchetype(params, seed);
  }
}
