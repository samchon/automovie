import type {
  IAutoMovieExportOptions,
  IAutoMovieImportedModelLod,
} from "@automovie/interface";

/**
 * Choose a level of detail of an imported model.
 *
 * @param levels The levels, the finest first.
 * @returns The level, or null when none has the name or stays within the limit. A level
 *   that states no triangles is within no limit.
 */
export function chooseImportedLevel(
  levels: readonly IAutoMovieImportedModelLod[],
  detail: IAutoMovieExportOptions.Detail,
): IAutoMovieImportedModelLod | null {
  return (
    levels.find((entry: IAutoMovieImportedModelLod): boolean =>
      detail.type === "level"
        ? entry.level === detail.level
        : entry.triangles !== undefined && entry.triangles <= detail.maximum,
    ) ?? null
  );
}
