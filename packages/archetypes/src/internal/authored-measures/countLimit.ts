import type { IAutoMovieModelLimit } from "@automovie/interface";

/**
 * The limit of a number of things the author must state: whole, and no fewer
 * than the object needs.
 *
 * @param least The fewest the object can have.
 * @param reason Why it has that many.
 * @param most The most it can have; no bound when absent.
 * @returns The limit of the dimension.
 */
export function countLimit<D extends string>(
  least: number,
  reason: string,
  most: number | null = null,
): IAutoMovieModelLimit<D> {
  return {
    required: true,
    minimum: least,
    maximum: most,
    whole: true,
    unit: "",
    source: reason,
  };
}
