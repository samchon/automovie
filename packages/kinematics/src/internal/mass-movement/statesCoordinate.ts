import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedCoordinateUse,
  IAutoMovieResolvedStatement,
} from "@automovie/interface";

import { statementInterval } from "../least-work/statementInterval";
import type { IMovementSource } from "./IMovementSource";

/**
 * Whether any statement gives the value or the rate of a coordinate within an interval, so that
 * the author turns it.
 */
export function statesCoordinate(
  { staging: { statements }, schedule }: Pick<IMovementSource, "staging" | "schedule">,
  body: number,
  coordinate: number,
  { start, end }: IAutoMovieMotionInterval,
): boolean {
  return statements.some((one) => {
    if (
      !listGiven(one).some((use) => use.body === body && use.coordinates.includes(coordinate))
    )
      return false;
    const own: IAutoMovieMotionInterval | null = statementInterval(
      one,
      schedule,
    );
    return own !== null && own.start < end && own.end > start;
  });
}

/** The coordinates that a statement gives. A goal on a frame names those that may move for it, which gives none. */
function listGiven(
  { statement, bodies, coordinates }: IAutoMovieResolvedStatement,
): readonly IAutoMovieResolvedCoordinateUse[] {
  if (statement.type === "base") {
    // The values of the keys are the first coordinates that a base names.
    const count: number = statement.keys.reduce(
      (sum, key) => sum + key.values.length,
      0,
    );
    return coordinates.slice(0, count).filter(({ body }) => body === bodies[0]);
  }
  if (statement.type === "keys" || statement.type === "lock")
    return coordinates;
  const first: boolean = (statement.type === "path" &&
    statement.course.type === "rate")
    || (statement.type === "goal" &&
      statement.aim.type === "measure" &&
      statement.aim.measure.type === "coordinate");
  return first ? coordinates.slice(0, 1) : [];
}
