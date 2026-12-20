import type { IAutoMovieFormationPlacement } from "@automovie/interface";

export function assertFormationSlot(
  formation: IAutoMovieFormationPlacement,
  slot: number,
): void {
  if (slot < 0 || slot >= formation.count)
    throw new RangeError(
      `Formation "${formation.id}" slot ${slot} is outside 0..${formation.count - 1}.`,
    );
}
