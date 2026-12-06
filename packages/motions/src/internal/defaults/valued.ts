import type { IAutoMovieMotionHumanDefault } from "@automovie/interface";

/**
 * A reading's value and its use.
 */
export function valued(
  given: IAutoMovieMotionHumanDefault.IEntry,
  value: IAutoMovieMotionHumanDefault.Value,
  overridden: boolean,
  source: IAutoMovieMotionHumanDefault.ISource,
): IAutoMovieMotionHumanDefault.IValued {
  return {
    value,
    use: { key: given.key, value, unit: given.unit, source, overridden },
  };
}
