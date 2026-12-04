import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";

import * as ServiceCabinet from "./ServiceCabinet";

import { AutoMovieArchetypeVendingMachine } from "../../architecture/AutoMovieArchetypeVendingMachine";

export function createVendingMachineArchetype(
  params: AutoMovieArchetypeVendingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVendingMachine.Affordance,
  AutoMovieArchetypeVendingMachine.Dimension
> {
  const cabinet: ServiceCabinet.ICabinet<AutoMovieArchetypeVendingMachine.Affordance> =
    ServiceCabinet.begin(
      "vendingMachine",
      "vending machine",
      "#b3202a",
      params,
      seed,
    );
  ServiceCabinet.faces(cabinet);
  return cabinet.builder.build(cabinet.mass);
}
