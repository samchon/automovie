import {
  IAutoMovieBuiltEnvironment,
  IAutoMoviePropRelation,
} from "@automovie/interface";

import type { IStagedProp } from "./IStagedProp";

/**
 * The environment a prop's geometry is judged against.
 *
 * The occupied space answers first, because that is the prop's own statement of
 * where it is. A prop that names no space but cites one building anyway (a leaf
 * that only declares which opening it fills) is still judged there: refusing to
 * measure it would let the strongest claim a prop can make, that it fits a
 * passage, go unchecked because a weaker one was left out.
 */
export function judgedEnvironment(
  entry: IStagedProp,
  relations: readonly IAutoMoviePropRelation[],
  environments: ReadonlyMap<string, IAutoMovieBuiltEnvironment>,
): IAutoMovieBuiltEnvironment | null {
  if (entry.located !== null) return entry.located;
  const cited: string[] = [];
  for (const relation of relations)
    if (relation.target.kind !== "prop-affordance")
      if (!cited.includes(relation.target.environment))
        cited.push(relation.target.environment);
  if (cited.length !== 1) return null;
  return environments.get([...cited][0]!) ?? null;
}
