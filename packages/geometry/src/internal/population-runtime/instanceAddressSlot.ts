import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

import { instanceAddress } from "./instanceAddress";

/** The slot of the member that has this address, or null without one. */
export function instanceAddressSlot(
  population: Pick<
    IAutoMoviePopulationPlacement,
    "id" | "count" | "layout" | "blocks"
  >,
  address: string,
): number | null {
  const { layout, count } = population;
  const stated: number =
    layout.kind === "explicit"
      ? layout.transforms.findIndex(
          ({ id }): boolean => address === `population:${population.id}:${id}`,
        )
      : -1;
  const numbered: number = Number(/:slot:(\d{6,})$/.exec(address)?.[1] ?? -1);
  return (
    [stated, numbered].find(
      (slot): boolean =>
        slot >= 0 &&
        slot < count &&
        instanceAddress(population, slot) === address,
    ) ?? null
  );
}
