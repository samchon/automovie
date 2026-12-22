import type { IAutoMovieModelLimit } from "@automovie/interface";

import type { AutoMovieArchetypePetBowl } from "../../models/props/household/AutoMovieArchetypePetBowl";

/**
 * Limits of one authored pet-bowl measurement, positive and required.
 *
 * @param unit The measurement's unit.
 * @param reason The geometric reason the value is positive.
 * @returns The limit of the dimension.
 */
export function petBowlLimit(
  unit: "m" | "kg",
  reason: string,
): IAutoMovieModelLimit<AutoMovieArchetypePetBowl.Dimension> {
  return {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit,
    source: reason,
  };
}
