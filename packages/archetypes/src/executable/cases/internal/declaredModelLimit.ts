import type {
  IAutoMovieModelChoice,
  IAutoMovieModelDraw,
  IAutoMovieModelLimit,
  IAutoMovieModelOption,
} from "@automovie/interface";

/** Find an active declared limit for `dimension` along chosen branches. */
export function declaredModelLimit(
  draw: IAutoMovieModelDraw,
  dimension: string,
): IAutoMovieModelLimit | undefined {
  if (draw.limits?.[dimension] !== undefined) return draw.limits[dimension];
  return findInChoices(draw.choices, dimension);
}

function findInOption(
  option: IAutoMovieModelOption,
  dimension: string,
): IAutoMovieModelLimit | undefined {
  if (option.limits?.[dimension] !== undefined) return option.limits[dimension];
  return findInChoices(option.choices, dimension);
}

function findInChoices(
  choices: Readonly<Record<string, IAutoMovieModelChoice>> | undefined,
  dimension: string,
): IAutoMovieModelLimit | undefined {
  for (const choice of Object.values(choices ?? {})) {
    if (choice.value === undefined) continue;
    const selected: IAutoMovieModelOption | undefined =
      choice.options[choice.value];
    if (selected === undefined) continue;
    const found: IAutoMovieModelLimit | undefined = findInOption(
      selected,
      dimension,
    );
    if (found !== undefined) return found;
  }
  return undefined;
}
