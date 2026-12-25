import type { IRigFinding } from "./IRigFinding";

/** Leave out each finding that says the same as an earlier one. */
export function distinctFindings(
  findings: readonly IRigFinding[],
): readonly IRigFinding[] {
  return [...new Map(findings.map((finding): [string, IRigFinding] => [
    JSON.stringify([finding.kind, finding.segments, finding.value, finding.reason]), finding,
  ])).values()];
}
