import type { ITimed } from "../leg-solving/ITimed";
import { statementInterval } from "../schedule-setting/statementInterval";

/** Whether a change that releases all of a body, with its root, ends at a second. */
export function isReleasedUntil(
  { staging, schedule: { seconds } }: Pick<ITimed, "staging" | "schedule">,
  body: number,
  second: number,
): boolean {
  return staging.statements.some(
    ({ statement, bodies }, number) =>
      statement.type === "release" &&
      statement.joints === undefined &&
      bodies[0] === body &&
      statementInterval(staging, seconds, number).end === second,
  );
}
