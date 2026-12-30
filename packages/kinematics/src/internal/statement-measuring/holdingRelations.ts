import type {
  AutoMovieCompilerSide,
  AutoMovieResolvedNumbers,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingScalar,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import type { IMeasureBound } from "../motion-measuring/IMeasureBound";
import { bindLead } from "../staged-motion/bindLead";
import { holdsAt } from "../staged-motion/holdsAt";
import { spanOf } from "../staged-motion/spanOf";
import { askRange } from "./askRange";

/**
 * The relations that hold at one second, each with the share of the place of `b` that `a`
 * gives.
 *
 * Where a relation states no share, a body that is fixed or the world gives all of it. Else
 * each side gives the half, so either one is carried with the other.
 */
export function holdingRelations(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
  second: number,
  side: AutoMovieCompilerSide,
): readonly AutoMovieKinematicsFrameReading.IRelation[] {
  return prepareRelations(staging, seconds)(second, side);
}

/** Keep declaration order and prepare a variable lead only when its relation first holds. */
export function prepareRelations(
  staging: IAutoMovieResolvedStaging,
  seconds: Float64Array,
) {
  const stands = (frame: IAutoMovieResolvedFrame): boolean =>
    frame.type === "derived"
      ? frame.of.length > 0 && frame.of.every(stands)
      : frame.body < 0 || staging.bodies[frame.body]!.fixed;
  const rows = staging.statements.flatMap((resolved, number) => {
    const { statement, frames, from, to } = resolved;
    if (statement.type !== "relation") return [];
    const interval = spanOf({ seconds }, from, to, resolved.cuts);
    if (!interval) return [];
    const [a, b] = [frames[0]!, frames[1]!];
    const { lead }: { readonly lead?: AutoMovieResolvedNumbers<IAutoMovieStagingScalar> } = statement;
    let bound: IMeasureBound | null | undefined;
    let inferred: number | undefined;
    const read = (second: number, side: AutoMovieCompilerSide, missing?: (statement: number) => void): number => {
      if (lead === undefined) {
        inferred ??= stands(a) ? 1 : stands(b) ? 0 : 0.5;
        return inferred;
      }
      if (typeof lead === "number") return lead;
      if (bound === undefined) bound = bindLead(resolved, lead, seconds);
      if (bound === null) {
        missing?.(number);
        inferred ??= lead.keys[0]?.value ?? 0;
        return inferred;
      }
      return askRange({ least: bound, most: null }, second, side).least;
    };
    return [{ interval, a, b, read }];
  });
  return (second: number, side: AutoMovieCompilerSide, missing?: (statement: number) => void): readonly AutoMovieKinematicsFrameReading.IRelation[] => {
    const result: AutoMovieKinematicsFrameReading.IRelation[] = [];
    for (const { interval, a, b, read } of rows)
      if (holdsAt(interval, second, side)) result.push({ a, b, lead: read(second, side, missing) });
    return result;
  };
}
