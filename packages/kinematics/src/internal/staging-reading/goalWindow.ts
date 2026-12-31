import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IReading } from "./IReading";
import { addDuration } from "./addDuration";
import { arrivalGoal } from "./arrivalGoal";
import { isWholeStaging } from "./isWholeStaging";

/**
 * Bind a finite stay after all exact ties are known, including later declarations.
 * A single goal has one edge and two copies of the same named moment. Cuts keep
 * their own edge numbers, separate from the moments named in the declaration.
 */
export function goalWindow(
  reading: IReading,
  resolved: IAutoMovieResolvedStatement,
  coincides: (first: number, last: number) => boolean,
  atEvent?: (moment: number) => boolean,
): IAutoMovieResolvedStatement {
  const { statement, from, to, address } = resolved;
  if (statement.type !== "goal" || statement.when.type !== "interval" ||
      statement.when.to === null || statement.when.atCoincidence !== "moment")
    return resolved;
  if (!coincides(from, to)) {
    if (!reading.closed) {
      const mayCoincide: boolean = isWholeStaging(reading, from, to) ||
        atEvent?.(from) === true || atEvent?.(to) === true;
      addDuration(reading, address, from, to, mayCoincide ? 0 : reading.staging.tolerance.time);
    }
    return resolved;
  }
  return arrivalGoal(resolved);
}
