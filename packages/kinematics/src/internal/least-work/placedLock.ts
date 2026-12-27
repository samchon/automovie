import type { IAutoMovieMotionInterval, IAutoMovieResolvedStatement } from "@automovie/interface";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IPlacedUnknown } from "./IPlacedUnknown";

/** A lock keeps the value reached at entry until release. Only a body already alive can approach that value. */
export function placedLock(
  { staging, schedule: { seconds } }: Pick<AutoMovieKinematicsBaseChecking.IProps, "staging" | "schedule">,
  roots: Int32Array,
  row: IAutoMovieResolvedStatement,
  interval: IAutoMovieMotionInterval,
  add: (placement: IPlacedUnknown) => void,
): void {
  if (row.statement.type !== "lock") return;
  for (const use of row.coordinates.slice(0, row.statement.coordinates.length)) {
    const { from, to } = staging.bodies[use.body]!;
    const birth = seconds[from]!;
    const start = Math.max(interval.start, birth);
    const end = Math.min(interval.end, seconds[to]!);
    if (!(start < end)) continue;
    for (const axis of use.coordinates)
      add({
        unknown: roots[use.body]! + 1 + axis,
        interval: { start, end },
        ...(birth < start ? { afterStart: true } : {}),
      });
  }
}
