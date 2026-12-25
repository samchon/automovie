import type { IReadingFault } from "./IReadingFault";
import type { ReadingPath } from "./ReadingPath";

/**
 * Say that a name names nothing here.
 *
 * @param what What the name should name, such as "a link".
 * @param known The names that exist.
 */
export function describeUnknown(
  segments: ReadingPath,
  name: string,
  what: string,
  known: Iterable<string>,
): IReadingFault {
  return {
    kind: "reference",
    segments,
    value: name,
    expected: `The id of ${what}`,
    reason: `"${name}" names no such part: ${what} is needed here.`,
    fix: "Name one of the existing parts, or declare this one.",
    feasible: { kind: "alternatives", values: Array.from(known) },
  };
}
