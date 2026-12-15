import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/**
 * A reading's value and its use, as fresh data: the value and source are
 * copied, so no caller holds the table's or a beneath part's objects.
 */
export function valued(
  given: IAutoMovieMotionHumanDefault.IEntry,
  value: IAutoMovieMotionHumanDefault.Value,
  overridden: boolean,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanDefault.IValued {
  return {
    value: structuredClone(value),
    use: {
      key: given.key,
      value: structuredClone(value),
      unit: given.unit,
      source: structuredClone(source),
      overridden,
    },
  };
}
