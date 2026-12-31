import type { IAutoMoviePartUse } from "@automovie/interface";

/** Apply a copy's model inputs after removing the family's list of placements. */
export function copyUseOf(
  common: IAutoMoviePartUse,
  copy: NonNullable<IAutoMoviePartUse["copies"]>[number],
): IAutoMoviePartUse {
  const { seed, detail, values, choices } = copy;
  if (seed === undefined && detail === undefined && !values && !choices) return common;
  return {
    ...common,
    ...(seed !== undefined && { seed }),
    ...(detail !== undefined && { detail }),
    ...(values && { values: { ...common.values, ...values } }),
    ...(choices && { choices: { ...common.choices, ...choices } }),
  };
}
