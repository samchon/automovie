import type { IAutoMovieMotionInterval } from "@automovie/interface";

import { rigidFrame } from "../frame-moving/rigidFrame";
import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/**
 * Numbers of the bodies whose speed may change at once at a second, because a relation begins or
 * ends there or because something strikes them.
 *
 * What strikes one body goes on through every other relation that holds then, but not through
 * a body that stands fixed.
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
    return [{ ends, changes: start === second || end === second }];
  });
  // The set is read on while it grows, so all that hangs together is reached.
  const struck: Set<number> = new Set([
    ...met,
    ...here.filter(({ changes }) => changes).flatMap(({ ends }) => ends),
  ]);
  for (const body of struck)
    if (!staging.bodies[body]!.fixed)
      for (const { ends } of here)
      if (
      ends.includes(body)
    )
      ends.forEach((
      other,
    ) => struck.add(other));
  return struck;
}
