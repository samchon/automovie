import type {
  IAutoMovieExportOptions,
  IAutoMovieImportedModelLod,
} from "@automovie/interface";

/**
 * Choose a level of detail of an imported model.
 *
 * @param levels The levels, the finest first. There is at least one.
 * @returns The level and whether it is the one asked for. Without a level of the
 *   name the finest one stands in, and without one inside the limit the coarsest.
 *   A level that states no triangles is within no limit.
 */
export function chooseImportedLevel(
  levels: readonly IAutoMovieImportedModelLod[],
  detail: IAutoMovieExportOptions.Detail,
): { level: IAutoMovieImportedModelLod; asked: boolean } {
  const found: IAutoMovieImportedModelLod | undefined = levels.find(
    (entry: IAutoMovieImportedModelLod): boolean =>
      detail.type === "level"
        ? entry.level === detail.level
        : entry.triangles !== undefined && entry.triangles <= detail.maximum,
  );
  return {
    level: found ?? (detail.type === "level" ? levels[0]! : levels.at(-1)!),
    asked: found !== undefined,
  };
}
