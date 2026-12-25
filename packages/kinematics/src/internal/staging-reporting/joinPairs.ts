import type { IPairFinding } from "./IPairFinding";
import { compareTexts } from "./compareTexts";

/**
 * Join what was found of the same bodies in the same way without a gap of time between, and
 * order it by both bodies and by time.
 *
 * The one that is missed more, or that came nearer, tells the numbers.
 *
 * @param time The tolerance of time, which is no gap.
 */
export function joinPairs(
  findings: readonly IPairFinding[],
  time: number,
): readonly IPairFinding[] {
  const groups: Map<string, IPairFinding[]> = new Map();
  for (
    const finding of
    [...findings].sort((a, b) => a.interval.start - b.interval.start)
  ) {
    const { a, b, outcome, part, statement } = finding;
    const key: string = JSON.stringify([
      a,
      b,
      statement,
      part,
      outcome.type,
      outcome.type === "untested" ? outcome.missing : null,
    ]);
    const group: IPairFinding[] = groups.get(key) ?? [];
    groups.set(key, group);
    const before: IPairFinding | undefined = group.at(-1);
    if (before && finding.interval.start <= before.interval.end + time)
      group[group.length - 1] = {
        ...(isWorse(finding, before) ? finding : before),
        interval: { start: before.interval.start, end: Math.max(before.interval.end, finding.interval.end) },
      };
    else group.push(finding);
  }
  return [...groups.values()].flat().sort((a, b) =>
    a.a - b.a || a.b - b.b || a.interval.start - b.interval.start || a.statement - b.statement || compareTexts(a.part ?? "", b.part ?? ""));
}

function isWorse(one: IPairFinding, other: IPairFinding): boolean {
  if (one.outcome.type === "nearest" && other.outcome.type === "nearest")
    return one.outcome.remains.value >
    other.outcome.remains.value;
  return (one.least ?? Infinity) < (other.least ?? Infinity);
}
