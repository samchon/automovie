import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
} from "@automovie/interface";

/**
 * The limit of one measurement the author may leave out, above zero where stated.
 *
 * @param unit The measurement's unit.
 * @param reason The geometric reason a stated value is above zero.
 * @returns The limit of the dimension.
 */
export function optionalLimit<D extends string>(
  unit: AutoMovieModelUnit,
  reason: string,
): IAutoMovieModelLimit<D> {
  return { unit, minimum: 0, maximum: null, open: "minimum", source: reason };
}
