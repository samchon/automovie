import type { IAutoMovieBuiltBoundary, IAutoMovieBuiltEnvironment, IAutoMovieDrawingOpeningPlace } from "@automovie/interface";

import { buildingOfAny } from "./buildingOfAny";
import { compareCodeUnits } from "../text-order/compareCodeUnits";

/*
 * Sort the validated host boundary's space ids and report its building only
 * when every side belongs to one unit. Sorting costs O(S log S) plus each
 * building query; the returned space list is a copy and no boundary or location
 * is cached.
 */
export function openingPlace(
  environment: IAutoMovieBuiltEnvironment,
  boundary: IAutoMovieBuiltBoundary,
): IAutoMovieDrawingOpeningPlace {
  const separates: string[] = [...boundary.spaces].sort(
    compareCodeUnits,
  );
  return {
    kind: "opening",
    building: buildingOfAny(environment, separates),
    boundary: boundary.id,
    separates,
  };
}
