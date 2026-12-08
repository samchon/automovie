import type { AutoMovieArchetypeVendingMachine } from "../../architecture/AutoMovieArchetypeVendingMachine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IServiceCabinetCabinet } from "./IServiceCabinetCabinet";
import { beginServiceCabinet } from "./beginServiceCabinet";
import { facesServiceCabinet } from "./facesServiceCabinet";

/**
 * A snack vending machine with the front and right side of its standing cabinet
 * available for actor contacts.
 */
export function createVendingMachineArchetype(
  params: AutoMovieArchetypeVendingMachine.IParams = {},
  seed?: number,
): AutoMovieArchetype<
  AutoMovieArchetypeVendingMachine.Affordance,
  AutoMovieArchetypeVendingMachine.Dimension
> {
  const cabinet: IServiceCabinetCabinet<AutoMovieArchetypeVendingMachine.Affordance> =
    beginServiceCabinet(
      "vendingMachine",
      "vending machine",
      "#b3202a",
      params,
      seed,
    );
  facesServiceCabinet(cabinet);
  return cabinet.builder.build(cabinet.mass);
}
