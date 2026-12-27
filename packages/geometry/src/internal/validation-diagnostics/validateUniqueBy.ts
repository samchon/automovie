import type { IAutoMovieConstraintViolation } from "@automovie/interface";

import { pushViolation } from "../validation-shared/pushViolation";
import type { IUniqueByEntry } from "./IUniqueByEntry";

/** Scan ids with a seen set, reporting later occurrences at supplied paths. */
export function validateUniqueBy(
  entries: IUniqueByEntry[],
  label: string,
  violations: IAutoMovieConstraintViolation[],
): void {
  const seen: Set<string> = new Set<string>();
  for (const entry of entries) {
    if (seen.has(entry.id))
      pushViolation(
        violations,
        "type",
        entry.path,
        `${label} "${entry.id}" must be unique`,
        entry.id,
      );
    seen.add(entry.id);
  }
}
