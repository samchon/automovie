import type { IAutoMovieError, IAutoMovieResult } from "@automovie/interface";

import { listArchetypeFaults } from "./listArchetypeFaults";

/** Preserve each authored field and its compiler explanation in traversal order. */
export function explainArchetypeFaults(
  result: IAutoMovieResult<unknown, IAutoMovieError, unknown>,
): string {
  return listArchetypeFaults(result)
    .map(({ path, reason }) => `${path}: ${reason}`)
    .join("; ");
}
