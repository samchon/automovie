import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
  IAutoMovieModelSource,
} from "@automovie/interface";

/**
 * The limit of one measurement the author must state, above zero.
 *
 * @param unit The measurement's unit.
 * @param reason The geometric reason the value is above zero, or the rule that asks for it.
 * @returns The limit of the dimension.
 */
export function authoredLimit<D extends string>(
  unit: AutoMovieModelUnit,
  reason: string | IAutoMovieModelSource,
): IAutoMovieModelLimit<D> {
  return {
    required: true,
    minimum: 0,
    maximum: null,
    open: "minimum",
    unit,
    source: reason,
  };
}
