import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import { StatementWalk } from "../motion-measuring/StatementWalk";
import { walkBounds } from "../motion-measuring/walkBounds";

/**
 * The seconds from which the directions of a relation keep their values, rising and each once.
 *
 * @param begin Second at which the relation begins. A value that the solve chose is kept from it.
 */
export function keptSeconds(
  resolved: IAutoMovieResolvedStatement,
  seconds: Float64Array,
  begin: number,
): readonly number[] {
  if (resolved.statement.type !== "relation") return [];
  const walk: StatementWalk = new StatementWalk(resolved);
  walk.window();
  const found: Set<number> = new Set();
  for (const direction of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES) {
    const stated = resolved.statement.hold?.[direction];
    if (stated?.type === "bounded") walkBounds(walk, seconds, stated);
    else if (stated?.type === "held")
      walkBounds(walk, seconds, { least: stated.value });
    else if (stated?.type === "kept") found.add(seconds[walk.moment()]!);
    else if (stated?.type === "rested") {
      if (stated.at !== undefined) walk.moment();
      found.add(begin);
    }
  }
  return [...found].sort((a, b) => a - b);
}
