import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

import { instanceAddress } from "./instanceAddress";
import { statedPopulationMember } from "./statedPopulationMember";

/** The slot of the member that has this address, or null without one. */
export function instanceAddressSlot(
  population: Pick<
    IAutoMoviePopulationPlacement,
    "id" | "count" | "layout" | "blocks"
  >,
  address: string,
): number | null {
  const { count, layout } = population;
  const prefix: string = `population:${population.id}:`;
  if (!address.startsWith(prefix)) return null;
  const name: string = address.slice(prefix.length);
  const stated: number =
    layout.kind === "explicit"
      ? layout.transforms.findIndex(
          (_, slot): boolean => statedPopulationMember(population, slot)?.id === name,
        )
      : -1;
  if (stated >= 0 && stated < count) return stated;
  const numbered: number = Number(/^slot:(\d{6,})$/.exec(name)?.[1] ?? -1);
  return numbered >= 0 &&
    numbered < count &&
    instanceAddress(population, numbered) === address
    ? numbered
    : null;
}
