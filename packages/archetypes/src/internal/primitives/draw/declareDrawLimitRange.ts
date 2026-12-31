import type {
  AutoMovieModelUnit,
  IAutoMovieModelLimit,
  IAutoMovieModelSource,
} from "@automovie/interface";

/** State one general bounded limit for an authored value. */
export function declareDrawLimitRange<Dimension extends string>(
  unit: AutoMovieModelUnit,
  minimum: IAutoMovieModelLimit<Dimension>["minimum"],
  maximum: IAutoMovieModelLimit<Dimension>["maximum"],
  reason: string | IAutoMovieModelSource,
  options?: Pick<IAutoMovieModelLimit<Dimension>, "open" | "whole" | "required">,
): IAutoMovieModelLimit<Dimension> {
  const limit: IAutoMovieModelLimit<Dimension> = {
    minimum,
    maximum,
    unit,
    source: reason,
  };
  return options !== undefined ? { ...limit, ...options } : limit;
}
