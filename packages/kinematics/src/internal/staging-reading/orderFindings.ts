import type { IReadingFinding } from "./IReadingFinding";

/**
 * Put findings in the order of the staging and tell each once: all passes of a cycle read
 * the same text, so they find the same faults.
 */
export function orderFindings(findings: readonly IReadingFinding[]): IReadingFinding[] {
  const seen: Set<string> = new Set<string>();
  const fields: Map<string, number> = new Map([["bodies", 0], ["statements", 1]]);
  for (const { segments } of findings)
    for (const segment of segments) if (typeof segment === "string" && fields.has(segment) === false) fields.set(segment, fields.size);
  return findings.filter(({ kind, segments, reason }): boolean => {
    const key: string = JSON.stringify([kind, segments, reason]);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  }).sort(({ segments: a }: IReadingFinding, { segments: b }: IReadingFinding): number => {
    for (let index: number = 0; index < Math.min(a.length, b.length); ++index) {
      const order: number = rankOf(a[index]!) - rankOf(b[index]!);
      if (order !== 0) return order;
    }
    return a.length - b.length;
  });

  /** Bodies first, then statements, then the fields as they were met. An entry of a list goes by its number. */
  function rankOf(segment: string | number): number {
    return typeof segment === "number" ? segment : fields.get(segment)!;
  }
}
