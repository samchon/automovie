import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { validateUniqueBy } from "../validation-diagnostics/validateUniqueBy";
import type { IValidateUniqueIdsItem } from "./IValidateUniqueIdsItem";

/**
 * Map record ids to element paths before validateUniqueBy checks duplicates.
 */
export function validateUniqueIds(
  items: readonly IValidateUniqueIdsItem[],
  path: string,
  label: string,
  violations: IAutoMovieConstraintViolation[],
): void {
  validateUniqueBy(
    items.map(
      (
        item: IValidateUniqueIdsItem,
        index: number,
      ): { id: string; path: string } => ({
        id: item.id,
        path: `${path}[${index}].id`,
      }),
    ),
    label,
    violations,
  );
}
