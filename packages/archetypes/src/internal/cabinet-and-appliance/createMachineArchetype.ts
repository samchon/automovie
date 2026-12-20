import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import { createAtmArchetype } from "./createAtmArchetype";
import { createPayStationArchetype } from "./createPayStationArchetype";
import { createVendingMachineArchetype } from "./createVendingMachineArchetype";

/** A saved vending machine, pay station or cash machine. */
export function createMachineArchetype(
  params: AutoMovieArchetypeMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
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
