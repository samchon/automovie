import type { IAutoMovieArchetypeError, IAutoMovieResult } from "@automovie/interface";

import { refuseBuildingInput } from "./refuseBuildingInput";

/**
 * Admit a strictly positive metre dimension and retain its value.
 */
export function positiveBuildingMetres(value: number, path: string): IAutoMovieResult<number, IAutoMovieArchetypeError, null> {
  if (!Number.isFinite(value) || value <= 0)
    return refuseBuildingInput(
      path,
      value,
      `${path} must be positive`,
      "Give the dimension as a finite number of metres greater than zero.",
    );
  return { success: true, value };
}
