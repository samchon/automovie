import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
  IAutoMovieModelSource,
} from "@automovie/interface";

/** Require a measurement above zero in the stated unit. */
export function declareDrawLimitPositive<Dimension extends string>(
  unit: AutoMovieModelUnit,
  reason: string | IAutoMovieModelSource,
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
