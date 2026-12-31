import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  AutoMovieResolvedNumbers,
  IAutoMovieDirections,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import type { IMeasureBounds } from "../motion-measuring/IMeasureBounds";
import { StatementWalk } from "../motion-measuring/StatementWalk";
import { resolveMeasures } from "../motion-measuring/resolveMeasures";
import { walkBounds } from "../motion-measuring/walkBounds";

/**
 * Find the ranges that a relation or a goal asks for, by the name of the direction, or by
 * `null` for a measure.
 *
 * @param seconds The second of each moment, for bounds that change over time.
 */
export function statementBounds(
  one: IAutoMovieResolvedStatement,
  seconds: Float64Array,
): ReadonlyMap<string | null, IMeasureBounds> {
  const { statement } = one;
  const found: Map<string | null, IMeasureBounds> = new Map();
  if (statement.type !== "relation" && statement.type !== "goal") return found;
  if (statement.type === "goal" && statement.aim.type === "measure")
    return found.set(null, resolveMeasures(one, seconds).aim!);

  const hold: AutoMovieResolvedNumbers<IAutoMovieDirections> =
    (statement.type === "relation" ? statement.hold : statement.aim.type === "frame" ? statement.aim.hold : undefined) ??
      {};
  const walk: StatementWalk = new StatementWalk(one);
  walk.window();
  for (const name of AutoMovieGeometryRigReadingOperations.DIRECTION_NAMES) {
    const direction = hold[name];
    if (direction?.type === "kept") walk.moment();
    else if (direction?.type === "held") {
      // A still frame can miss a moving request. Preserve the key cuts for
      // movementParts and use the very same cubic for both sides of a hold.
      const { least } = walkBounds(walk, seconds, { least: direction.value });
      if (least?.cuts.length) found.set(name, { least, most: least });
    } else if (direction?.type === "bounded")
      found.set(name, walkBounds(walk, seconds, direction));
  }
  return found;
}
