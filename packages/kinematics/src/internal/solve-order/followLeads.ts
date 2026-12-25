import type { ILeadPart } from "./ILeadPart";
import type { ILeadSpan } from "./ILeadSpan";

/**
 * Tell which part each of several leaders of one body has, from the times in which they hold.
 *
 * One that holds only within the time of another never leads. So the others end in the order
 * in which they begin. From each to the next the lead goes over between the begin of the later
 * one and the end of the earlier one, by a step that rises from 0 to 1. The part of a leader is
 * the step that brings it less the step that takes it away. A later step never lies above an
 * earlier one, so no part is below 0, their sum is 1 at every second, and each is 0 when its
 * leader begins or ends. Leaders of the same time have equal parts.
 *
 * @returns The part of each, or `null` for one that never leads.
 */
export function followLeads(
  spans: readonly ILeadSpan[],
): readonly (ILeadPart | null)[] {
  const isSame = (one: ILeadSpan, other: ILeadSpan): boolean => one.begin === other.begin &&
    one.end === other.end;
  const isWithin = (one: ILeadSpan, other: ILeadSpan): boolean =>
    one.begin >= other.begin &&
      one.end <= other.end &&
      isSame(one, other) === false;
  const row: readonly ILeadSpan[] = spans
    .filter((one: ILeadSpan, at: number): boolean =>
      spans.some((other): boolean => isWithin(one, other)) === false && spans.findIndex((
        other,
      ): boolean => isSame(one, other)) === at)
    .sort((one: ILeadSpan, other: ILeadSpan): number => one.begin - other.begin);
  return spans.map((one: ILeadSpan): ILeadPart | null => {
    const at: number = row.findIndex((other: ILeadSpan): boolean =>
      isSame(one, other),
    );
    if (at < 0) return null;
    const before: ILeadSpan | undefined = row[at - 1];
    const behind: ILeadSpan | undefined = row[at + 1];
    return {
      part: 1 / spans.filter((other: ILeadSpan): boolean => isSame(one, other)).length,
      gains: before === undefined ? null : { from: one.from, to: before.to },
      yields: behind === undefined ? null : { from: behind.from, to: one.to },
    };
  });
}
