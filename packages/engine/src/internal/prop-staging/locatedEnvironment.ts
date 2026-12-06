import {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropSpec,
} from "@automovie/interface";

/**
 * The environment a prop's `in-space` relation names, when declared exactly
 * once.
 */
export function locatedEnvironment(
  prop: IAutoMoviePropSpec,
  unique: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
): IAutoMovieBuiltEnvironment | null {
  for (const relation of prop.placement?.relations ?? [])
    if (relation.kind === "in-space" && relation.target.kind === "space")
      return unique.get(relation.target.environment) ?? null;
  return null;
}
