import type { IAutoMoviePopulationPlacement } from "@automovie/interface";

export function assertFormationSlot(
  population: Pick<IAutoMoviePopulationPlacement, "id" | "count">,
  slot: number,
): void {
  if (!Number.isInteger(slot) || slot < 0 || slot >= population.count)
    throw new RangeError(
      `Population "${population.id}" slot ${slot} is outside 0..${population.count - 1}.`,
    );
}
