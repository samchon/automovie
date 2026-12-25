import type {
  IAutoMovieResolvedStaging,
  IAutoMovieStagingAddress,
} from "@automovie/interface";

/**
 * The name under which answers about one statement are kept.
 *
 * It follows from the ids and passes that the author wrote. So a statement that is added
 * before it renames nothing.
 */
export function unitOf(
  staging: IAutoMovieResolvedStaging,
  statement: number,
): string {
  const { path, passes }: IAutoMovieStagingAddress = staging.statements[statement]!.address;
  return [staging.staging.id, ...path, ...passes].join("/");
}
