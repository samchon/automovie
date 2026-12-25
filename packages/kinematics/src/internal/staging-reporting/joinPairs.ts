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
  if (findings.length === 0) return [];
  const groups: Map<string, IPairFinding[]> = new Map();
  const ordered: IPairFinding[] = findings.slice().sort(
    (a, b) => a.interval.start - b.interval.start,
  );
  for (let i: number = 0; i < ordered.length; ++i) {
    const finding: IPairFinding = ordered[i]!;
    const { a, b, outcome, part, statement } = finding;
    const partKey: string = part === null ? "N" : `S${part.length}:${part}`;
    const missingKey: string =
      outcome.type === "untested" ? outcome.missing : "";
    const key: string = `${a}:${b}:${statement}:${outcome.type}:${partKey}:${missingKey}`;
    let group: IPairFinding[] | undefined = groups.get(key);
    if (group === undefined) {
      group = [];
      groups.set(key, group);
    }
    const before: IPairFinding | undefined = group[group.length - 1];
    if (before && finding.interval.start <= before.interval.end + time)
      group[group.length - 1] = {
        ...(isWorse(finding, before) ? finding : before),
        interval: {
          start: before.interval.start,
          end: Math.max(before.interval.end, finding.interval.end),
        },
      };
    else group.push(finding);
  }
  const merged: IPairFinding[] = [];
  for (const group of groups.values())
    for (let i: number = 0; i < group.length; ++i) merged.push(group[i]!);
  return merged.sort(
    (a, b) =>
      a.a - b.a ||
      a.b - b.b ||
      a.interval.start - b.interval.start ||
      a.statement - b.statement ||
      compareTexts(a.part ?? "", b.part ?? ""),
  );
}

function isWorse(one: IPairFinding, other: IPairFinding): boolean {
  if (one.outcome.type === "nearest" && other.outcome.type === "nearest")
    return one.outcome.remains.value > other.outcome.remains.value;
  return (one.least ?? Infinity) < (other.least ?? Infinity);
}
