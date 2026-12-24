import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * What a relation holds in each direction. A direction that is absent is held at 0.
 *
 * The reading has already filled in what the sites hold where the relation states nothing.
 */
export function holdOf(
  staging: IAutoMovieResolvedStaging,
  relation: number,
): AutoMovieResolvedNumbers<IAutoMovieDirections> {
  const { statement } = staging.statements[relation]!;
  return statement.type === "relation" && statement.hold !== undefined
    ? statement.hold
    : {};
}
