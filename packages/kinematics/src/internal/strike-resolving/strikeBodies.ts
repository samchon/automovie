import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";
import { joltedBodies } from "../staged-motion/joltedBodies";
import { stopsBlow } from "../staged-motion/stopsBlow";

/**
 * Numbers of the bodies whose speeds are solved together at a second, because a relation of one of them
 * begins or ends there or because something strikes one.
 *
 * They hang together through the relations that hold then, up to a body with no moving part. Which
 * of them may jump there is judged by `prepareJumpReasons` and by the written motion.
 *
 * @param met Bodies that strike each other there without a relation.
 */
export function strikeBodies(
  { staging, schedule }: Pick<ITimed, "staging" | "schedule">,
  second: number,
  met: readonly number[] = [],
): ReadonlySet<number> {
  const here = staging.statements.flatMap(({ statement, frames }, number) => {
    if (statement.type !== "relation") return [];
    const { start, end }: IAutoMovieMotionInterval = statementInterval(
      staging,
      schedule.seconds,
      number,
    );
    if (second < start || end < second) return [];
    const ends: readonly number[] = frames.slice(0, 2).flatMap((frame) => {
      const body: number = rigidFrame(frame)?.body ?? -1;
      return body < 0 ? [] : [body];
    });
    const blow = (start === second && (statement.begin?.speed ?? 0) > 0) ||
      (end === second && (statement.end?.speed ?? 0) > 0);
    return [{ ends, blow, changes: start === second || end === second }];
  });
  const reached = joltedBodies(
    [...met, ...here.filter(({ blow }) => blow).flatMap(({ ends }) => ends)],
    here.map(({ ends }) => ends),
    (body) => stopsBlow(staging.bodies[body]!),
  );
  return new Set([
    ...reached,
    ...here.filter(({ changes }) => changes).flatMap(({ ends }) => ends),
  ]);
}
