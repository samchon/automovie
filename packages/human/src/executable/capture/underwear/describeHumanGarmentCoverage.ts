import type { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";

/**
 * Name the failed evidence of one coverage report on a single line.
 *
 * A capture record keeps only an error's message, so the message carries the
 * evidence that the report attached as the cause would otherwise lose. Each
 * failed region gives its witness failures by type in first-failure order,
 * its uncovered points and openings when present, and its covered and
 * required areas. Each shell with findings follows, with its anchor and
 * placement counts. Both lists keep report order.
 */
export function describeHumanGarmentCoverage(
  report: AutoMovieArchetypeUnderwear.ICoverageReport,
): string {
  const findings: string[] = [];
  if (report.regions.length === 0) findings.push("no required region");
  for (const region of report.regions) {
    if (region.success) continue;
    const { count, failures }: AutoMovieArchetypeUnderwear.IWitnessReport = region.witnesses;
    const types: Map<AutoMovieArchetypeUnderwear.WitnessFailure, number> = new Map();
    for (const witness of failures)
      types.set(witness.type, (types.get(witness.type) ?? 0) + 1);
    const evidence: string[] = [
      `${failures.length} of ${count} witnesses failed` + (types.size === 0 ? "" : ` (${[...types].map(
        ([type, total]: [AutoMovieArchetypeUnderwear.WitnessFailure, number]): string => `${type} ${total}`,
      ).join(", ")})`),
    ];
    if (region.uncovered.length !== 0)
      evidence.push(`${region.uncovered.length} uncovered points`);
    if (region.openings.length !== 0)
      evidence.push(`${region.openings.length} openings`);
    evidence.push(
      `${region.coveredArea.toPrecision(6)} of ${region.requiredArea.toPrecision(6)} m^2 covered`,
    );
    findings.push(
      `${region.name}${region.missing ? " without its panel" : ""}: ${evidence.join(", ")}`,
    );
  }
  for (const shell of report.shells) {
    const totals: [string, number][] = [
      ["unbound", shell.unbound.length],
      ["detached", shell.detached.length],
      ["sunken", shell.sunken.length],
      ["straddling", shell.straddling.length],
      ["reversed", shell.reversed.length],
    ];
    const counts: string[] = shell.malformed
      ? ["malformed"]
      : totals
          .filter(([, total]: [string, number]): boolean => total !== 0)
          .map(([name, total]: [string, number]): string => `${total} ${name}`);
    if (counts.length !== 0)
      findings.push(`${shell.name} shell: ${counts.join(", ")}`);
  }
  return findings.join("; ");
}
