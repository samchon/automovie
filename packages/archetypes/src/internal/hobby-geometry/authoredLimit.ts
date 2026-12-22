import type { IAutoMovieModelLimit } from "@automovie/interface";

/**
 * A required authored measurement above zero.
 *
 * @param unit Metres or kilograms.
 * @returns The declared limit.
 */
export function authoredLimit<D extends string>(
  unit: "m" | "kg",
): IAutoMovieModelLimit<D> {
  return {
    required: true,
    unit,
    minimum: 0,
    maximum: null,
    open: "minimum",
    source: "An authored measurement of the object, above zero.",
  };
}
