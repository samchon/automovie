import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { keyedAt } from "../joint-keeping/keyedAt";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { waysAt } from "../way-playing/waysAt";

/**
 * The speed with which a statement wants its end to move at one of its moments, metres per
 * second, or `null` when it leaves the speed open.
 *
 * It is 0 for one that turns alone, for one that states a rate of something else than a place or a
 * distance, because no way of an end belongs to it, and for one that only bounds a rate. A key that
 * states no rate or none but 0 is met at rest like any other pose.
 */
export function speedAsked(
  { staging, schedule, ways }: Pick<ITimed, "staging" | "schedule" | "ways">,
  number: number,
  second: number,
): number | null {
  const { statement } = staging.statements[number]!;
  if (statement.type === "keys")
    return [...keyedAt(staging.statements[number]!, schedule.seconds, second).values()].some((
      { rate },
    ) => (rate ?? 0) !== 0) ? 0 : null;
  const { start, end }: IAutoMovieMotionInterval = statementInterval(
    staging,
    schedule.seconds,
    number,
  );
  if (statement.type === "goal") {
    if (statement.aim.type === "measure") {
      const { measure, within: { least, most } } = statement.aim;
      if (measure.type !== "rate") return null;
      return measure.of.type === "distance" && typeof least === "number" && least === most
        ? Math.abs(least)
        : 0;
    }
    if (statement.aim.velocity === undefined) return null;
    const { linear } = statement.aim.velocity;
    return linear === undefined ? 0 : AutoMovieGeometryVector3.length(linear);
  }
  if (statement.type === "relation") {
    const speed: number | undefined =
      second === start
        ? statement.begin?.speed
        : second === end
          ? statement.end?.speed
          : undefined;
    return speed ?? null;
  }
  const way = waysAt(ways, second, second === end ? "left" : "right").find(
    (one) => one.statement === number,
  );
  return way === undefined
    ? null
    : AutoMovieGeometryVector3.length(way.velocity.linear);
}
