import type { IReadingFinding } from "./IReadingFinding";

/**
 * Put findings in the order of the staging and tell each once: all passes of a cycle read
 * the same text, so they find the same faults.
 */
export function orderFindings(findings: readonly IReadingFinding[]): IReadingFinding[] {
  const seen: Set<string> = new Set<string>();
  return findings.filter(({ kind, segments, reason }): boolean => {
    const key: string = JSON.stringify([kind, segments, reason]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort(compareFindings);
}

/** Compare by part of the staging, then by the numbers on the way. Fields of one record keep their order. */
function compareFindings({ segments: a }: IReadingFinding, { segments: b }: IReadingFinding): number {
  const part: number = partOf(a?.[0]) - partOf(b?.[0]);
  if (part !== 0) return part;
  for (let index: number = 0; index < Math.min(a?.length ?? 0, b?.length ?? 0); ++index) {
    const [left, right] = [a![index]!, b![index]!];
    if (typeof left === "number" && typeof right === "number" && left !== right) return left - right;
    if (left !== right) return 0;
  }
  return 0;
}

/** Bodies first, then statements, then the rest. */
function partOf(name: string | number | undefined): number {
  return name === "bodies" ? 0 : name === "statements" ? 1 : 2;
}
