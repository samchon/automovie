import { AutoMovieCoreModelCompiler } from "@automovie/core";

import type { AutoMovieArchetypeMachine } from "../../models/architecture/interior/AutoMovieArchetypeMachine";
import type { AutoMovieArchetypeVendingMachine } from "../../models/architecture/interior/AutoMovieArchetypeVendingMachine";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { declareServiceCabinet } from "./declareServiceCabinet";
import { drawMachine } from "./drawMachine";

/**
 * A snack vending machine with the front and right side of its standing cabinet
 * available for actor contacts.
 */
export function createVendingMachineArchetype(
  params: AutoMovieArchetypeVendingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeVendingMachine.Affordance,
  AutoMovieArchetypeVendingMachine.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawMachine("vendingMachine", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const { values, choices } = dimensions.value;
  const size = values as Readonly<
    Record<AutoMovieArchetypeMachine.Dimension, number>
  >;
  const cabinet = declareServiceCabinet(size, "#b3202a");
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeVendingMachine.Affordance,
    AutoMovieArchetypeMachine.Dimension
  >({
    id: params.id,
    name: `vending machine ${choices.model}`,
    dimensions: dimensions.value,
    parts: [cabinet.part],
    connections: [cabinet.connection],
    sites: cabinet.sites,
    physics: { mass: size.mass, material: "composite", acoustic: "metal" },
  });
}
