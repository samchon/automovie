import type { IRigFinding } from "./IRigFinding";

/** Leave out each finding that says the same as an earlier one. */
export function distinctFindings(
  findings: readonly IRigFinding[],
): readonly IRigFinding[] {
  return [...new Map(findings.map((finding): [string, IRigFinding] => [
    JSON.stringify([
      finding.producer,
      finding.kind,
      finding.severity,
      finding.segments,
      finding.value,
      finding.expected,
      finding.reason,
      finding.fix,
      finding.feasible ?? null,
      finding.termination ?? null,
      finding.witness ?? null,
      finding.verdict ?? null,
      finding.causes ?? null,
    ]),
    finding,
  ])).values()];
}
