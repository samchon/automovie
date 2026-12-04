import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";

import type { Support } from "./Support";
import type { ISingleAxleSupport } from "./ISingleAxleSupport";
import { refuseTowing } from "./refuseTowing";

/**
 * Return the single-axle support that authored ground requires, refusing any
 * other support.
 */
export function requireSingleAxle<Id extends string, D extends string>(
  trailer: AutoMovieArchetype<Id, D>,
  coupling: Id,
  support: Support<Id> | undefined,
): ISingleAxleSupport {
  if (support?.kind !== "singleAxle")
    refuseTowing(
      trailer.archetype,
      coupling,
      "ground",
      "Authored ground under the axle needs declared single-axle support",
    );
  return support;
}
