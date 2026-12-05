import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { AutoMovieEngineValidation } from "../../validation/AutoMovieEngineValidation";

/**
 * Map record ids to element paths before validateUniqueBy checks duplicates.
 */
export function validateUniqueIds(
  items: readonly IValidateUniqueIdsItem[],
  path: string,
  label: string,
  violations: IAutoMovieConstraintViolation[],
): void {
  AutoMovieEngineValidation.validateUniqueBy(
    items.map(
      (item: { id: string }, index: number): { id: string; path: string } => ({
        id: item.id,
        path: `${path}[${index}].id`,
      }),
    ),
    label,
    violations,
  );
}

interface IValidateUniqueIdsItem {
  id: string;
}
