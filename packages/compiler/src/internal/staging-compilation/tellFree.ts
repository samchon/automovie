import type { IAutoMovieResolvedStatement } from "@automovie/interface";

import type { IPasses } from "./IPasses";
import type { ITimed } from "./ITimed";
import { locateStatement } from "./locateStatement";
import { stagingFinding } from "./stagingFinding";

/**
 * Name the contacts with something that moves whose second no step could find.
 *
 * Two frames of two bodies meet at a second that follows from the movement of the target. A distance,
 * and a target that hangs on the same body, come at the earliest second that the bounds allow, so
 * another meeting is played than the declared one.
 *
 * A contact on which no step has worked is left to the leg that works on it.
 *
 * @param met Numbers of the contacts that a step has found.
 * @param worked Numbers of the steps that were worked on.
 */
export function tellFree(
  { staging, reads, schedule, steps, open }: ITimed,
  met: ReadonlySet<number>,
  worked: ReadonlySet<number>,
): readonly IPasses.IFinding[] {
  const isWorked = (number: number): boolean => {
    const second: number = schedule.seconds[staging.statements[number]!.from]!;
    return Array.from(worked).some((step) =>
      steps[step]!.stretches.some(
        ({ body, from, to }) =>
          reads.statements[number]!.changes.includes(body) && schedule.seconds[from]! <= second && second <= schedule.seconds[to]!,
      ),
    );
  };
  // @todo Find the second of a distance and of a target on the same body, and tell nothing here.
  return open.flatMap(({ statement: number }): readonly IPasses.IFinding[] => {
    if (met.has(number) || !isWorked(number)) return [];
    const { statement, address, from }: IAutoMovieResolvedStatement = staging.statements[number]!;
    return [
      stagingFinding({
        kind: "uncalculated",
        segments: locateStatement(staging.staging.statements, address),
        value: statement.type,
        expected: "A stated second for a contact with something that moves",
        reason: `The second of this contact follows from a movement, and the engine finds it only where two frames of two bodies meet. It is played at ${schedule.seconds[from]!} s, the earliest second that the bounds allow.`,
        fix: "State the second of this contact, or a wanted duration that leads to it.",
      }),
    ];
  });
}
