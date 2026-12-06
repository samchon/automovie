import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { environmentBuildingOfSpace } from "../built-envelope/environmentBuildingOfSpace";

/*
 * The one building unit a set of validated regions belongs to, or `null` when
 * the set is empty or two regions belong to different units: a passage between
 * two buildings belongs to neither alone.
 *
 * Query every space through the architecture owner and collect distinct
 * returned units, so graph membership rather than id spelling decides. Work is
 * the sum of those graph queries with O(S) temporary strings; no result is
 * cached across mutable designs.
 */
export function buildingOfAny(
  environment: IAutoMovieBuiltEnvironment,
  spaces: readonly string[],
): string | null {
  const units: Set<string> = new Set(
    spaces.map((space: string): string =>
      environmentBuildingOfSpace(
        environment,
        space,
      ),
    ),
  );
  return units.size === 1 ? [...units][0]! : null;
}
