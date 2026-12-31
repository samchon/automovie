import type {
  AutoMovieModelUnit,
  IAutoMovieModelSource,
  IAutoMovieModelValue,
} from "@automovie/interface";

/** State one published size with its unit and source. */
export function declareDrawValue(
  unit: AutoMovieModelUnit,
  value: number,
  source: IAutoMovieModelSource,
  options?: Pick<IAutoMovieModelValue, "whole">,
): IAutoMovieModelValue {
  const published: IAutoMovieModelValue = { value, unit, source };
  return options?.whole === true ? { ...published, whole: true } : published;
}
