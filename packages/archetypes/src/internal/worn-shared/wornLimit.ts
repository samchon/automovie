import type { IAutoMovieModelLimit } from "@automovie/interface";

/**
 * Limit of one authored measurement, positive and required.
 *
 * @param unit The measurement's unit.
 * @param reason The geometric reason the value is positive.
 * @returns The limit of the dimension.
 */
export function wornLimit<Dimension extends string>(
  unit: "m" | "kg" | "degrees" | "kg/m2",
  reason: string,
): IAutoMovieModelLimit<Dimension> {
  return {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit,
    source: reason,
  };
}
