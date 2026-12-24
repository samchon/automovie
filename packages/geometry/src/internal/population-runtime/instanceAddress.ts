import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

import { statedPopulationMember } from "./statedPopulationMember";

/** The id of one member among all members of all populations. */
export function instanceAddress(
  population: Pick<IAutoMoviePopulationPlacement, "id" | "layout" | "blocks">,
  slot: number,
): string {
  const stated: string | undefined = statedPopulationMember(
    population,
    slot,
  )?.id;
  return stated === undefined
    ? `population:${population.id}:slot:${String(slot).padStart(6, "0")}`
    : `population:${population.id}:${stated}`;
}
