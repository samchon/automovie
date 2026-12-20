import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { drawMachine } from "./drawMachine";

/**
 * A snack vending machine with the front and right side of its standing cabinet
 * available for actor contacts.
 */
export function createVendingMachineArchetype(
  params: AutoMovieArchetypeVendingMachine.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeVendingMachine.Affordance,
  AutoMovieArchetypeMachine.Dimension
> {
  const cabinet = declareServiceCabinet("#b3202a");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "vendingMachine",
    name: params.model ? `vending machine ${params.model}` : "vending machine",
    draw: drawMachine("vendingMachine", params, seed),
    parts: [cabinet.part],
    connections: [cabinet.connection],
    sites: cabinet.sites,
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
