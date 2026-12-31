import { equalValues } from "../records/equalValues";
import type { IRigFinding } from "./IRigFinding";

/** Leave out each finding that says the same as an earlier one. */
export function distinctFindings(
  findings: readonly IRigFinding[],
): readonly IRigFinding[] {
  if (findings.length < 2) return findings;
  const groups = new Map<string, IRigFinding[]>();
  const result: IRigFinding[] = [];
  for (const finding of findings) {
    const key = JSON.stringify([
      finding.producer, finding.kind, finding.severity, finding.via, finding.segments, finding.reason,
    ]);
    const group = groups.get(key);
    if (group?.some((earlier) => equalValues(earlier, finding))) continue;
    if (group) group.push(finding);
    else groups.set(key, [finding]);
    result.push(finding);
  }
  return result;
}
